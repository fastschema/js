import { useForm, useStore } from "@tanstack/react-form";
import { dequal } from "dequal";
import {
  createDefaultFormValues,
  createRootZodSchema,
  hasUnsafeNumber,
  type PKType,
  type SchemaDefinition,
  type SchemaGeneratorOptions,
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
  dataOnly?: boolean;
  zodSchema?: T;
  onSubmit?: (data: z.infer<T>) => Promise<void> | void;
  onSuccess?: (data: z.infer<T>) => void;
}

export const useCreateContentForm = <T extends z.ZodObject = z.ZodObject>({
  schemaDef,
  initialData,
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
        const result = await fastschema.saveSchemaContent(schemaDef, payload);
        toast.success(`${label} saved successfully`);
        return result as z.infer<T>;
      } catch (error) {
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
  const initialDataRef = useRef(initialData);
  useEffect(() => {
    if (dequal(initialDataRef.current, initialData)) return;
    initialDataRef.current = initialData;
    if (isDirty || dequal(defaultValues, loadedValues.current)) return;
    loadedValues.current = defaultValues;
    reset();
  });

  return {
    form,
    formErrors: useStore(form.store, (state) => state.errors),
    isDirty,
    isSubmitting,
    canSubmit,
    reset,
    resetCount,
    pkValue,
    label,
    view,
    zones,
    getField: (name: string) => fieldMap.get(name),
  };
};
