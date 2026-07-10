import { useForm, useStore } from "@tanstack/react-form";
import { dequal } from "dequal";
import {
  createDefaultFormValues,
  createRootZodSchema,
  type PKType,
  type SchemaDefinition,
  type SchemaGeneratorOptions,
} from "fastschema";
import { useFastSchema } from "fastschema/react";
import { useCallback, useRef } from "react";
import { toast } from "sonner";

import {
  populateActiveFormViewSettings,
  schemaContentViews as contentViews,
  titleCase,
  type ViewType,
} from "@/components/fsui/fscommon";

import { createZones } from "./zone";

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
  const pkValue = initialData?.[schemaDef.primary_field || "id"] as PKType;
  const isEditing = Boolean(pkValue);
  const withRelations = !isEditing;
  const fieldMap = new Map(schemaDef.fields.map((f) => [f.name, f]));
  const label = titleCase(schemaDef.name);
  const _zodSchema =
    zodSchema ||
    createRootZodSchema(schemaDef, {
      withRelations,
      ...generatorOptions,
      isEditing,
    });
  const defaultValues = createDefaultFormValues<typeof _zodSchema>(
    schemaDef,
    initialData,
    {
      withRelations,
      ...generatorOptions,
      isEditing,
    },
  );

  const { view, zones } = dataOnly
    ? { view: contentViews[0] as ViewType, zones: {} }
    : (() => {
        const settings = schemaDef.settings?.form || {};
        const activeView = settings.active_view || contentViews[0].id;
        const savedView = settings.views?.[activeView];
        const _view: ViewType =
          contentViews.find((v) => v.id === activeView) || contentViews[0];
        return {
          view: _view,
          zones: createZones(
            schemaDef,
            Object.keys(savedView || {}).length > 0
              ? savedView
              : populateActiveFormViewSettings(schemaDef).zones,
            _view,
            isEditing,
          ),
        };
      })();

  const handleSubmit = useCallback(
    async (data: z.infer<T>) => {
      if (onSubmit) {
        await onSubmit(data);
        return;
      }

      try {
        const result = await fastschema.saveSchemaContent(schemaDef, data);
        onSuccess?.(result as z.infer<T>);
        toast.success(`${label} saved successfully`);
      } catch (error) {
        toast.error(`Failed to save ${label}: ${(error as Error).message}`);
        throw error;
      }
    },
    [fastschema, schemaDef, label, onSubmit, onSuccess],
  );

  // Discard must restore the values the server sent, not the values a later
  // render recomputed, so the snapshot is taken once.
  const loadedValues = useRef(defaultValues);

  const form = useForm({
    defaultValues,
    validators: { onChange: _zodSchema },
    onSubmit: async ({ value, formApi }) => {
      await handleSubmit(value as z.infer<T>);
      // A saved form is a clean form: rebase the baseline so the dirty guard
      // stops firing and Discard no longer offers to undo persisted values.
      loadedValues.current = value as typeof defaultValues;
      formApi.reset(value);
    },
  }) as unknown as UseFormReturnOnChangeType<T>;
  const reset = useCallback(() => {
    form.reset(loadedValues.current as never);
  }, [form]);

  const values = useStore(form.store, (state) => state.values);
  const isSubmitting = useStore(form.store, (state) => state.isSubmitting);
  const canSubmit = useStore(form.store, (state) => state.canSubmit);

  // Not `state.isDirty`: that flips the moment any field calls handleChange, and
  // the editor, JSON and relation fields normalize their value while mounting.
  // The user has changed nothing at that point, so compare against what loaded.
  const isDirty = !dequal(values, loadedValues.current);

  return {
    form,
    formErrors: useStore(form.store, (state) => state.errors),
    isDirty,
    isSubmitting,
    canSubmit,
    reset,
    pkValue,
    label,
    view,
    zones,
    getField: (name: string) => fieldMap.get(name),
  };
};
