import { useForm, useStore } from "@tanstack/react-form";
import { dequal } from "dequal";
import {
  createDefaultFormValues,
  createRootZodSchema,
  getVersionConflict,
  hasUnsafeNumber,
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
        const result = await fastschema.saveSchemaContent(
          schemaDef,
          payload,
          loadedVersion.current === undefined
            ? undefined
            : {
                baseVersion: loadedVersion.current,
                onVersion: (version) => {
                  loadedVersion.current = version;
                },
              },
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
    [fastschema, schemaDef, label, onSubmit, isEditing, primaryField],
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
    if (isSame || !isDirty) loadedVersion.current = baseVersion;
    if (isDirty || isSame) return;
    loadedValues.current = defaultValues;
    reset();
  });

  // Relations and files are saved at once. If the number is a higher one, someone else has
  // saved in between, and the next save has to tell it.
  const followVersion = useCallback((version?: number) => {
    if (
      loadedVersion.current !== undefined &&
      version === loadedVersion.current + 1
    ) {
      loadedVersion.current = version;
    }
  }, []);
  const getVersion = useCallback(() => loadedVersion.current, []);

  /** Saves the form over the version that was the conflict, but not a newer one. */
  const overwrite = () => {
    loadedVersion.current = conflict?.version;
    setConflict(null);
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
    followVersion,
    getVersion,
    closeConflict: () => setConflict(null),
    overwrite,
    pkValue,
    label,
    view,
    zones,
    getField: (name: string) => fieldMap.get(name),
  };
};
