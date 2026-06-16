import {
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
} from "@dnd-kit/core";
import { arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { useCallback, useState } from "react";

import { useSchemaEditForm } from "../../context";

import type { FieldDefinition, SchemaDefinition } from "fastschema";

type ListViewFields = SchemaDefinition["settings"]["list"]["views"][string];

/**
 * Custom hook for managing drag-and-drop state and logic for list view field ordering.
 */
export const useSchemaListViewDnd = ({
  activeView,
  viewFields,
}: {
  activeView?: string | null;
  viewFields: ListViewFields;
}) => {
  const form = useSchemaEditForm();
  const [activeField, setActiveField] = useState<FieldDefinition | undefined>(
    undefined,
  );

  const setListViewSettings = useCallback(
    (newFields: ListViewFields) => {
      if (!activeView) return;
      form.setFieldValue(`settings.list.views.${activeView}`, newFields);
    },
    [form, activeView],
  );

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const onDragStart = useCallback((event: DragStartEvent) => {
    const field = (
      event.active.data.current as { field: FieldDefinition } | undefined
    )?.field;
    setActiveField(field);
  }, []);

  const onDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;

      if (!over || active.id === over.id) {
        setActiveField(undefined);
        return;
      }

      const activeIndex = viewFields.findIndex((f) => f.field === active.id);
      const overIndex = viewFields.findIndex((f) => f.field === over.id);

      if (activeIndex === -1 || overIndex === -1) {
        setActiveField(undefined);
        return;
      }

      const reordered = arrayMove(viewFields, activeIndex, overIndex);
      setListViewSettings(reordered);
      setActiveField(undefined);
    },
    [viewFields, setListViewSettings],
  );

  return {
    sensors,
    activeField,
    onDragStart,
    onDragEnd,
  };
};
