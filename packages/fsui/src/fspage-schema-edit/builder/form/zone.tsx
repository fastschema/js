import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useStore } from "@tanstack/react-form";
import { fieldDefaultValues } from "fastschema";
import { Plus } from "lucide-react";
import { Fragment } from "react/jsx-runtime";

import { Button } from "@/components/ui/button";

import { Droppable, FieldPlaceholder } from "../../common";
import { useSchemaEditForm } from "../../context";
import { pickLabelField } from "../../pick-label-field";
import { editingFieldStore, labelAutoPickedStore } from "../../store";

import { SchemaFormFieldHandle } from "./field-handle";

import type { SchemaViewType } from "@/components/fsui/fscommon";
import type { ZoneFieldSettings } from "fastschema";

const hiddenFieldsKey = "settings.form.hidden_fields" as const;
const viewsKey = "settings.form.views" as const;
export const SchemaEditZone = <
  TView extends SchemaViewType<Record<string, string>>,
>({
  zoneId,
  view,
}: {
  zoneId: string;
  view: TView;
}) => {
  const form = useSchemaEditForm();

  const { items, fields, hiddenFields } = useStore(form.store, (state) => ({
    items: (state.values?.settings?.form?.views?.[view.id]?.[zoneId] ||
      []) as ZoneFieldSettings[],
    fields: state.values.fields,
    hiddenFields: state.values?.settings?.form?.hidden_fields || [],
  }));

  // Extract field names for SortableContext (needs string IDs)
  const sortableIds = items.map((item) => item.field);

  const setFieldHidden = (fieldName: string, hidden: boolean) => {
    const currentHidden = form.getFieldValue(hiddenFieldsKey) || [];
    const newHiddenFields = hidden
      ? Array.from(new Set([...currentHidden, fieldName]))
      : currentHidden.filter((f: string) => f !== fieldName);
    form.setFieldValue(hiddenFieldsKey, newHiddenFields);
  };

  const removeField = (fieldName: string) => {
    const currentFields = form.getFieldValue("fields") || [];
    const nextFields = currentFields.filter((f) => f.name !== fieldName);
    form.setFieldValue("fields", nextFields);

    // Keep primary/label pointers valid after a field is removed: reset the
    // primary to the default `id`, and re-pick the label from the survivors.
    if (form.getFieldValue("primary_field") === fieldName) {
      form.setFieldValue("primary_field", "");
    }
    if (form.getFieldValue("label_field") === fieldName) {
      const picked = pickLabelField(nextFields);
      form.setFieldValue("label_field", picked);
      labelAutoPickedStore.setState(true);
    }

    const allViews = form.getFieldValue(viewsKey) || {};
    const newViews: typeof allViews = {};
    for (const [viewId, viewZones] of Object.entries(allViews)) {
      newViews[viewId] = {};
      for (const [zId, zoneItems] of Object.entries(
        viewZones as Record<string, ZoneFieldSettings[]>,
      )) {
        newViews[viewId][zId] = zoneItems.filter(
          (item) => item.field !== fieldName,
        );
      }
    }
    form.setFieldValue(viewsKey, newViews);
  };

  return (
    <Droppable
      key={zoneId}
      id={`zone-${zoneId}`}
    >
      <SortableContext
        id={`zone-${zoneId}`}
        items={sortableIds}
        strategy={verticalListSortingStrategy}
      >
        <div className="bg-sidebar w-full rounded-lg border border-dashed p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-semibold">{view.zones[zoneId]}</h2>
            <Button
              type="button"
              size="icon"
              variant="outline"
              title="Add field to this zone"
              className="cursor-pointer"
              onClick={() => {
                editingFieldStore.setState({
                  zoneId,
                  field: fieldDefaultValues,
                });
              }}
            >
              <Plus className="size-4" />
            </Button>
          </div>
          <div className="flex min-h-[100px] flex-col gap-4">
            {items.map((item) => {
              const fieldName = item.field;
              const fieldIndex = fields?.findIndex((f) => f.name === fieldName);
              const field = fields[fieldIndex];
              if (!field) {
                return (
                  <FieldPlaceholder
                    key={fieldName}
                    id={fieldName}
                    isError
                  />
                );
              }

              return (
                <Fragment key={fieldName}>
                  <form.Field
                    name={`fields[${fieldIndex}]`}
                    children={() => null}
                  />
                  <SchemaFormFieldHandle
                    field={field}
                    zoneFieldSettings={item}
                    hiddenFields={hiddenFields}
                    setFieldHidden={setFieldHidden}
                    removeField={removeField}
                  />
                </Fragment>
              );
            })}
          </div>
        </div>
      </SortableContext>
    </Droppable>
  );
};
