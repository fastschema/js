import {
  DndContext,
  closestCenter,
  DragOverlay,
  MeasuringStrategy,
} from "@dnd-kit/core";
import { restrictToParentElement } from "@dnd-kit/modifiers";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useStore } from "@tanstack/react-form";
import { useCallback } from "react";

import { FieldPlaceholder } from "../../common";
import { useSchemaEditForm } from "../../context";

import { SchemaListAvailableField } from "./available-field";
import { useSchemaListViewDnd } from "./hooks";
import {
  SchemaListSelectedField,
  type ListViewFieldSettings,
} from "./selected-field";

import type { SchemaDefinition } from "fastschema";

type ListViewFields = SchemaDefinition["settings"]["list"]["views"][string];

export const SchemaListViewSettings = ({
  activeView,
}: {
  activeView?: string | null;
}) => {
  const form = useSchemaEditForm();

  const { fields, viewFields } = useStore(form.store, (state) => ({
    fields: state.values.fields,
    viewFields:
      state.values?.settings?.list?.views[activeView as string] ||
      state.values.fields.map((f) => ({
        field: f.name,
        invisible: false,
        filterable: true,
        sortable: true,
      })),
  }));

  const { sensors, activeField, onDragStart, onDragEnd } = useSchemaListViewDnd(
    {
      activeView,
      viewFields,
    },
  );

  const visibleFields = viewFields.filter((f) => !f.invisible);
  const visibleFieldNames = visibleFields.map((f) => f.field);

  const setFieldVisibility = useCallback(
    (fieldName: string, visible: boolean) => {
      if (!activeView) return;
      const listViewKey = `settings.list.views.${activeView}` as const;
      const currentView: ListViewFields = form.getFieldValue(listViewKey) || [];

      const fieldIndex = currentView.findIndex((f) => f.field === fieldName);
      if (fieldIndex === -1) {
        // Field not in view, add it
        if (visible) {
          form.setFieldValue(listViewKey, [
            ...currentView,
            { field: fieldName, sortable: true, filterable: true },
          ]);
        }
      } else {
        // Update existing field
        const updated = [...currentView];
        updated[fieldIndex] = {
          ...updated[fieldIndex],
          invisible: !visible,
        };
        form.setFieldValue(listViewKey, updated);
      }
    },
    [activeView, form],
  );

  const updateFieldSettings = useCallback(
    (fieldName: string, updates: Partial<ListViewFieldSettings>) => {
      if (!activeView) return;
      const listViewKey = `settings.list.views.${activeView}` as const;
      const currentView: ListViewFields = form.getFieldValue(listViewKey) || [];

      const fieldIndex = currentView.findIndex((f) => f.field === fieldName);
      if (fieldIndex === -1) return;

      const updated = [...currentView];
      updated[fieldIndex] = {
        ...updated[fieldIndex],
        ...updates,
      };
      form.setFieldValue(listViewKey, updated);
    },
    [activeView, form],
  );

  return (
    <div className="grid gap-3 lg:grid-cols-3 lg:gap-4">
      <div className="lg:col-span-1">
        <div className="bg-sidebar w-full rounded-lg border border-dashed p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-semibold">Available Fields</h2>
          </div>
          <div className="flex min-h-[100px] flex-col gap-4">
            {fields
              .filter((f) => !visibleFieldNames.includes(f.name))
              .map((field) => {
                return (
                  <SchemaListAvailableField
                    key={field.name}
                    field={field}
                    onShow={() => setFieldVisibility(field.name, true)}
                  />
                );
              })}
          </div>
        </div>
      </div>
      <div className="lg:col-span-2">
        <div className="bg-sidebar w-full rounded-lg border border-dashed p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-semibold">Display Fields</h2>
          </div>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            modifiers={[restrictToParentElement]}
            onDragStart={onDragStart}
            onDragEnd={onDragEnd}
            measuring={{
              droppable: {
                strategy: MeasuringStrategy.Always,
              },
            }}
          >
            <SortableContext
              items={visibleFieldNames}
              strategy={verticalListSortingStrategy}
            >
              <div className="flex min-h-[100px] flex-col gap-4">
                {visibleFields.map((viewField) => {
                  const field = fields.find((f) => f.name === viewField.field);
                  return field ? (
                    <SchemaListSelectedField
                      key={field.name}
                      field={field}
                      settings={viewField}
                      onHide={() => setFieldVisibility(field.name, false)}
                      onSettingsChange={(updates) =>
                        updateFieldSettings(field.name, updates)
                      }
                    />
                  ) : null;
                })}
              </div>
            </SortableContext>
            <DragOverlay adjustScale={false}>
              {activeField && (
                <FieldPlaceholder
                  id={activeField.name}
                  field={activeField}
                  opacity={0.9}
                />
              )}
            </DragOverlay>
          </DndContext>
        </div>
      </div>
    </div>
  );
};
