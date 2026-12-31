import { useForm, useStore } from "@tanstack/react-form";
import { dequal } from "dequal";
import {
  createDefaultFormValues,
  createRootZodSchema,
  getVersionConflict,
  hasUnsafeNumber,
  type Entity,
  type PKType,
  type SchemaDefinition,
  type SchemaGeneratorOptions,
  type VersionConflict,
} from "fastschema";
import { useFastSchema } from "fastschema/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import {
  populateActiveFormViewSettings,
  schemaContentViews as contentViews,
  slugToTitle,
  type ViewType,
} from "@/components/fsui/fscommon";

import { changedValues } from "./changed-values";
import {
  rememberRefused,
  withRefusedValues,
  type RefusedValues,
} from "./refused-values";
import { createZones, fitView } from "./zone";

import type { UseFormReturnOnChangeType } from "../fsform/fsform";
import type z from "zod";

export interface UseCreateContentFormProps<T extends z.ZodObject = z.ZodObject>
  extends SchemaGeneratorOptions {
  schemaDef: SchemaDefinition;
  initialData?: z.infer<T>;
  /** The version of the initial data. A save fails if there is a newer one. */
  baseVersion?: number;
  dataOnly?: boolean;
  zodSchema?: T;
  onSubmit?: (data: z.infer<T>) => Promise<void> | void;
  onSuccess?: (data: z.infer<T>) => void;
}

export const useCreateContentForm = <T extends z.ZodObject = z.ZodObject>({
  schemaDef,
  initialData,
  baseVersion,
  dataOnly,
  zodSchema,
  onSubmit,
  onSuccess,
  ...generatorOptions
}: UseCreateContentFormProps<T>) => {
  const { fastschema } = useFastSchema();
  const primaryField = schemaDef.primary_field || "id";
  const pkValue = initialData?.[primaryField] as PKType;
  const isEditing = Boolean(pkValue);
  const withRelations = !isEditing;
  const fieldMap = new Map(schemaDef.fields.map((f) => [f.name, f]));
  const label = slugToTitle(schemaDef.name);
  const defaultValues = createDefaultFormValues<T>(schemaDef, initialData, {
    withRelations,
    ...generatorOptions,
    isEditing,
  });

  const { view, zones } = dataOnly
    ? { view: contentViews[0] as ViewType, zones: {} }
    : (() => {
        const settings = schemaDef.settings?.form || {};
        const activeView = settings.active_view || contentViews[0].id;
        const savedView = settings.views?.[activeView];
        const _view: ViewType =
          contentViews.find((v) => v.id === activeView) || contentViews[0];
        return fitView(
          _view,
          createZones(
            schemaDef,
            Object.keys(savedView || {}).length > 0
              ? savedView
              : populateActiveFormViewSettings(schemaDef).zones,
            _view,
            isEditing,
          ),
        );
      })();

  // The values the server has, as far as this form knows. Discard returns to
  // them, an update sends what differs from them, and TanStack Form needs them as
  // its default values: with older ones it would put the old values back.
  const loadedValues = useRef(defaultValues);
  const loadedVersion = useRef(baseVersion);
  const [conflict, setConflict] = useState<VersionConflict | null>(null);
  /** The answer to the conflict of a field that saves at once. */
  const decide = useRef<((overwrite: boolean) => void) | null>(null);
  const last = useRef<Promise<unknown>>(Promise.resolve());

  // Every request of the form is based on the version that the one before it has made. If
  // they overlapped, the form would be in conflict with itself.
  const inOrder = useCallback(<R,>(request: () => Promise<R>): Promise<R> => {
    if (loadedVersion.current === undefined) return request();
    const next = last.current.then(request);
    last.current = next.catch(() => undefined);
    return next;
  }, []);
  const versionOptions = useCallback(
    () =>
      loadedVersion.current === undefined
        ? undefined
        : {
            baseVersion: loadedVersion.current,
            onVersion: (version?: number) => {
              loadedVersion.current = version;
            },
          },
    [],
  );

  // A number that JavaScript already rounded cannot be edited, so it must not be
  // checked either: the user could do nothing about the error.
  const _zodSchema =
    zodSchema ||
    createRootZodSchema(
      {
        ...schemaDef,
        fields: schemaDef.fields.filter(
          ({ name, type }) =>
            type.startsWith("float") ||
            !hasUnsafeNumber(loadedValues.current[name as never]),
        ),
      },
      {
        withRelations,
        ...generatorOptions,
        isEditing,
        loadedValues: isEditing ? loadedValues.current : undefined,
      },
    );
  const refused = useRef<RefusedValues>(new Map());

  const handleSubmit = useCallback(
    async (data: z.infer<T>): Promise<z.infer<T> | undefined> => {
      if (onSubmit) {
        await onSubmit(data);
        return undefined;
      }

      const payload = isEditing
        ? changedValues(data, loadedValues.current, primaryField)
        : data;
      try {
        const result = await inOrder(() =>
          fastschema.saveSchemaContent(schemaDef, payload, versionOptions()),
        );
        toast.success(`${label} saved successfully`);
        return result as z.infer<T>;
      } catch (error) {
        const newer = getVersionConflict(error);
        if (newer) {
          setConflict(newer);
          throw error;
        }
        toast.error(`Failed to save ${label}: ${(error as Error).message}`);
        throw error;
      }
    },
    [
      fastschema,
      schemaDef,
      label,
      onSubmit,
      isEditing,
      primaryField,
      inOrder,
      versionOptions,
    ],
  );

  const form = useForm({
    defaultValues: loadedValues.current,
    validators: {
      onChange: withRefusedValues(_zodSchema, refused.current) as never,
    },
    // A submit with errors marks the fields and moves the focus to the first.
    canSubmitWhenInvalid: true,
    onSubmit: async ({ value, formApi }) => {
      const result = await handleSubmit(value as z.infer<T>).catch(
        async (error: unknown) => {
          rememberRefused(
            refused.current,
            error,
            isEditing && !onSubmit
              ? changedValues(value, loadedValues.current, primaryField)
              : value,
          );
          await formApi.validate("change");
          throw error;
        },
      );
      // A saved form is a clean form: rebase the baseline and reset before
      // handing off to onSuccess. A success handler that navigates away (e.g.
      // create -> the record's edit page) then sees a pristine form, so the
      // router's unsaved-changes guard does not fire on the redirect. Discard
      // also stops offering to undo the values that were just persisted.
      loadedValues.current = value as typeof defaultValues;
      formApi.reset(value);
      if (result !== undefined) {
        onSuccess?.(result as z.infer<T>);
      }
    },
  }) as unknown as UseFormReturnOnChangeType<T>;
  // The JSON, rich text and color fields copy their value when they mount, so a
  // reset also has to mount the fields again. The page uses this as their key.
  const [resetCount, setResetCount] = useState(0);
  const reset = useCallback(() => {
    form.reset(loadedValues.current as never);
    setResetCount((count) => count + 1);
  }, [form]);

  const values = useStore(form.store, (state) => state.values);
  const isSubmitting = useStore(form.store, (state) => state.isSubmitting);
  const canSubmit = useStore(form.store, (state) => state.canSubmit);

  // Not `state.isDirty`: that flips the moment any field calls handleChange,
  // also when the value ends up as it was loaded.
  const isDirty = !dequal(values, loadedValues.current);

  // The page may load the record again, for example after a save. Show it, unless
  // that would throw away an edit.
  const initialRef = useRef({ initialData, baseVersion });
  useEffect(() => {
    if (dequal(initialRef.current, { initialData, baseVersion })) return;
    initialRef.current = { initialData, baseVersion };
    const isSame = dequal(defaultValues, loadedValues.current);
    // With unsaved edits, the form stays based on the version it was loaded from.
    // A lower number is the answer to a load that a request of the form has overtaken.
    const isOlder = (baseVersion ?? Infinity) < (loadedVersion.current ?? 0);
    if ((isSame || !isDirty) && !isOlder) loadedVersion.current = baseVersion;
    if (isDirty || isSame) return;
    loadedValues.current = defaultValues;
    reset();
  });

  /** Saves a relation or a file at once. The unsaved values of the form stay as they are. */
  const updateRecord = useCallback(
    (data: Entity) =>
      inOrder(async () => {
        for (;;) {
          try {
            return await fastschema
              .schema(schemaDef.name)
              .update(pkValue, data, versionOptions());
          } catch (error) {
            const newer = getVersionConflict(error);
            if (!newer) throw error;
            const overwrites = await new Promise<boolean>((resolve) => {
              decide.current = resolve;
              setConflict(newer);
            });
            if (!overwrites) throw error;
            loadedVersion.current = newer.version;
          }
        }
      }),
    [fastschema, schemaDef.name, pkValue, inOrder, versionOptions],
  );
  const getVersion = useCallback(() => loadedVersion.current, []);

  const answerField = (overwrites: boolean) => {
    const answer = decide.current;
    decide.current = null;
    answer?.(overwrites);
    return answer !== null;
  };
  const closeConflict = () => {
    setConflict(null);
    answerField(false);
  };

  /** Saves over the version that was the conflict, but not over a newer one. */
  const overwrite = () => {
    const version = conflict?.version;
    setConflict(null);
    if (answerField(true)) return;
    loadedVersion.current = version;
    // The error of a failed save was already shown.
    void form.handleSubmit().catch(() => undefined);
  };

  return {
    form,
    formErrors: useStore(form.store, (state) => state.errors),
    isDirty,
    isSubmitting,
    canSubmit,
    reset,
    resetCount,
    conflict,
    conflictBase: loadedVersion.current ?? 0,
    updateRecord,
    getVersion,
    inOrder,
    closeConflict,
    overwrite,
    pkValue,
    label,
    view,
    zones,
    getField: (name: string) => fieldMap.get(name),
  };
};
