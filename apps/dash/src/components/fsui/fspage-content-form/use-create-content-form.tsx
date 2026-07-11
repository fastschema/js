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
import { useCallback, useEffect, useRef, useState } from "react";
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
    async (data: z.infer<T>): Promise<z.infer<T> | undefined> => {
      if (onSubmit) {
        await onSubmit(data);
        return undefined;
      }

      try {
        const result = await fastschema.saveSchemaContent(schemaDef, data);
        toast.success(`${label} saved successfully`);
        return result as z.infer<T>;
      } catch (error) {
        toast.error(`Failed to save ${label}: ${(error as Error).message}`);
        throw error;
      }
    },
    [fastschema, schemaDef, label, onSubmit],
  );

  // Discard must restore the values the server sent, not the values a later
  // render recomputed, so the snapshot is taken once.
  const loadedValues = useRef(defaultValues);

  const form = useForm({
    defaultValues,
    validators: { onChange: _zodSchema },
    onSubmit: async ({ value, formApi }) => {
      const result = await handleSubmit(value as z.infer<T>);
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
  const reset = useCallback(() => {
    form.reset(loadedValues.current as never);
  }, [form]);

  const values = useStore(form.store, (state) => state.values);
  const isSubmitting = useStore(form.store, (state) => state.isSubmitting);
  const canSubmit = useStore(form.store, (state) => state.canSubmit);

  // The editor, JSON, relation and time fields reshape their loaded value in
  // their own mount effects. Those run before this parent effect, so rebase the
  // baseline once here, onto the settled values, otherwise an untouched form is
  // born dirty. Submit rebases again to the saved value, so this stays a one-off.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    loadedValues.current = form.store.state.values;
    setSettled(true);
  }, [form]);

  // Not `state.isDirty`: that flips the moment any field calls handleChange while
  // mounting, which is not the user changing anything. Compare against the loaded
  // baseline, and stay pristine until it settles.
  const isDirty = settled && !dequal(values, loadedValues.current);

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
