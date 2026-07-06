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
import { SchemaListSelectedField } from "./selected-field";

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

  // Display list keeps every field the view references (visible or dimmed); the
  // eye toggles the dimmed state in place, the x removes it back to Available.
  const displayFields = viewFields.filter((vf) =>
    fields.some((f) => f.name === vf.field),
  );
  const displayNames = displayFields.map((f) => f.field);

  const updateView = useCallback(
    (next: ListViewFields) => {
      if (!activeView) return;
      form.setFieldValue(`settings.list.views.${activeView}`, next);
    },
    [activeView, form],
  );

  const addToView = useCallback(
    (fieldName: string) => {
      const current: ListViewFields =
        form.getFieldValue(`settings.list.views.${activeView}`) || [];
      if (current.some((f) => f.field === fieldName)) return;
      updateView([
        ...current,
        { field: fieldName, sortable: true, filterable: true },
      ]);
    },
    [activeView, form, updateView],
  );

  const removeFromView = useCallback(
    (fieldName: string) => {
      const current: ListViewFields =
        form.getFieldValue(`settings.list.views.${activeView}`) || [];
      updateView(current.filter((f) => f.field !== fieldName));
    },
    [activeView, form, updateView],
  );

  const setFieldInvisible = useCallback(
    (fieldName: string, invisible: boolean) => {
      const current: ListViewFields =
        form.getFieldValue(`settings.list.views.${activeView}`) || [];
      updateView(
        current.map((f) => (f.field === fieldName ? { ...f, invisible } : f)),
      );
    },
    [activeView, form, updateView],
  );

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[340px_1fr] lg:items-start">
      <div className="bg-muted/40 rounded-lg border p-4">
        <h2 className="mb-3 px-1 text-sm font-semibold">Available Fields</h2>
        <div className="flex min-h-[80px] flex-col gap-2">
          {fields
            .filter((f) => !displayNames.includes(f.name))
            .map((field) => (
              <SchemaListAvailableField
                key={field.name}
                field={field}
                onShow={() => addToView(field.name)}
              />
            ))}
          {fields.filter((f) => !displayNames.includes(f.name)).length === 0 && (
            <div className="text-muted-foreground flex min-h-[80px] items-center justify-center rounded-md border border-dashed text-sm">
              All fields are shown
            </div>
          )}
        </div>
      </div>
      <div className="bg-card rounded-lg border p-4">
        <h2 className="mb-3 px-1 text-sm font-semibold">Display Fields</h2>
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
            items={displayNames}
            strategy={verticalListSortingStrategy}
          >
            <div className="flex min-h-[80px] flex-col gap-2">
              {displayFields.map((viewField) => {
                const field = fields.find((f) => f.name === viewField.field);
                return field ? (
                  <SchemaListSelectedField
                    key={field.name}
                    field={field}
                    settings={viewField}
                    onToggleVisible={(visible) =>
                      setFieldInvisible(field.name, !visible)
                    }
                    onRemove={() => removeFromView(field.name)}
                  />
                ) : null;
              })}
            </div>
          </SortableContext>
          <DragOverlay adjustScale={false}>
            {activeField && (
              <FieldPlaceholder id={activeField.name} field={activeField} />
            )}
          </DragOverlay>
        </DndContext>
      </div>
    </div>
  );
};
