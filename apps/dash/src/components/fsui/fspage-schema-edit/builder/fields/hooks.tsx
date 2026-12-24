import { useStore } from "@tanstack/react-form";
import {
  fieldDefaultValues,
  type FieldType,
  type ZoneFieldSettings,
} from "fastschema";
import { useCallback } from "react";

import { useSchemaEditForm } from "../../context";
import { pickLabelField } from "../../pick-label-field";
import { configuredFieldTypes } from "../../field-type-groups";
import {
  editingFieldStore,
  labelAutoPickedStore,
  newFieldStore,
} from "../../store";
import { useSaveField } from "../../field/hooks";

/** First `field`, `field_2`, `field_3`... not already used by another field. */
const uniqueFieldName = (existing: Set<string>): string => {
  const base = "field";
  if (!existing.has(base)) return base;
  let i = 2;
  while (existing.has(`${base}_${i}`)) i++;
  return `${base}_${i}`;
};

/**
 * Live fields array plus helpers used by the Fields tab: append a field by type,
 * remove one (cleaning every reference), and reorder the list via drag.
 */
export const useFieldsTab = () => {
  const form = useSchemaEditForm();
  const fields = useStore(form.store, (s) => s.values.fields) || [];
  // A fresh append is not editing an existing field, so pass no editing target.
  const saveField = useSaveField({ editingField: undefined, schemaForm: form });

  const appendFieldType = useCallback(
    (type: FieldType) => {
      // relation/file need a target schema and enum needs its values; open the
      // editor rather than append.
      if (configuredFieldTypes.includes(type)) {
        editingFieldStore.setState({ field: { ...fieldDefaultValues, type } });
        return;
      }
      const names = new Set(
        form.getFieldValue("fields")?.map((f) => f.name) ?? [],
      );
      const name = uniqueFieldName(names);
      // Empty label so the row's inline editor auto-derives it from the name
      // the user types; the row auto-opens because we flag it as new.
      saveField({ ...fieldDefaultValues, type, name, label: "" });
      newFieldStore.setState(name);
    },
    [form, saveField],
  );

  const removeField = useCallback(
    (fieldName: string) => {
      const nextFields = (form.getFieldValue("fields") || []).filter(
        (f) => f.name !== fieldName,
      );
      form.setFieldValue("fields", nextFields);

      // Keep primary/label pointers valid: reset primary to the default `id`,
      // and re-pick the label from the survivors when the removed field was it.
      if (form.getFieldValue("primary_field") === fieldName) {
        form.setFieldValue("primary_field", "");
      }
      if (form.getFieldValue("label_field") === fieldName) {
        form.setFieldValue("label_field", pickLabelField(nextFields));
        labelAutoPickedStore.setState(true);
      }

      // Drop the field from every form view zone.
      const formViews = form.getFieldValue("settings.form.views") || {};
      const nextFormViews: typeof formViews = {};
      for (const [viewId, zones] of Object.entries(formViews)) {
        nextFormViews[viewId] = {};
        for (const [zoneId, items] of Object.entries(
          zones as Record<string, ZoneFieldSettings[]>,
        )) {
          nextFormViews[viewId][zoneId] = items.filter(
            (item) => item.field !== fieldName,
          );
        }
      }
      form.setFieldValue("settings.form.views", nextFormViews);

      // Drop the field from every list view.
      const listViews = form.getFieldValue("settings.list.views") || {};
      const nextListViews: typeof listViews = {};
      for (const [viewId, entries] of Object.entries(listViews)) {
        nextListViews[viewId] = (entries || []).filter(
          (e) => e.field !== fieldName,
        );
      }
      form.setFieldValue("settings.list.views", nextListViews);
    },
    [form],
  );

  return { form, fields, appendFieldType, removeField };
};
