import {
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
  type DragOverEvent,
} from "@dnd-kit/core";
import { arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { useCallback, useState } from "react";

import { useSchemaEditForm } from "../../context";

import type { SchemaViewType } from "@/components/fsui/fscommon";
import type {
  FieldDefinition,
  SchemaDefinition,
  ZoneFieldSettings,
} from "fastschema";

export type SchemaViewsConfig = SchemaDefinition["settings"]["form"]["views"];

/**
 * Custom hook for managing drag-and-drop state and logic for schema edit views.
 * Uses TanStack Form state directly instead of local state for better integration.
 */
export const useSchemaFormViewDnd = <
  TView extends SchemaViewType<Record<string, string>>,
>({
  view,
}: {
  view: TView;
}) => {
  type ZoneKeys = keyof typeof view.zones;

  const form = useSchemaEditForm();
  const views = form.getFieldValue("settings.form.views") || {};
  const [activeField, setActiveField] = useState<FieldDefinition | undefined>(
    undefined,
  );
  const items = views?.[view.id] as Record<string, ZoneFieldSettings[]>;

  const setFormViewSettings = useCallback(
    (newItems: Record<string, ZoneFieldSettings[]>) => {
      form.setFieldValue(`settings.form.views.${view.id}`, newItems);
    },
    [form, view.id],
  );

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  /**
   * Finds which zone contains a given item ID or zone container ID.
   * Supports both item IDs and "zone-{zoneKey}" container IDs.
   */
  const findContainer = useCallback(
    (id: string): ZoneKeys | undefined => {
      // Direct zone match
      if (id in items) return id as ZoneKeys;

      // Check for "zone-zoneKey" pattern
      if (id.startsWith("zone-")) {
        const zoneKey = id.slice(5) as ZoneKeys;
        if (zoneKey in items) return zoneKey;
      }

      // Find zone containing this item (comparing against item.field)
      return Object.keys(items).find((key) =>
        items[key as ZoneKeys].some((item) => item.field === id),
      ) as ZoneKeys | undefined;
    },
    [items],
  );

  /**
   * Finds the index of an item in a zone by field name
   */
  const findItemIndex = useCallback(
    (zoneItems: ZoneFieldSettings[], fieldName: string): number => {
      return zoneItems.findIndex((item) => item.field === fieldName);
    },
    [],
  );

  const onDragStart = useCallback((event: DragStartEvent) => {
    setActiveField(
      (event.active.data.current as unknown as { field: FieldDefinition })
        .field as FieldDefinition,
    );
  }, []);

  const onDragOver = useCallback(
    (event: DragOverEvent) => {
      const { active, over } = event;
      if (!over || active.id in items) return;

      const activeContainer = findContainer(active.id as string);
      const overContainer = findContainer(over.id as string);

      if (
        !activeContainer ||
        !overContainer ||
        activeContainer === overContainer
      ) {
        return;
      }

      // Move item between zones - update form state directly
      const activeItems = items[activeContainer];
      const overItems = items[overContainer];
      const activeIndex = findItemIndex(activeItems, active.id as string);
      const activeItem = activeItems[activeIndex];

      if (!activeItem) return;

      // Determine insertion index
      let newIndex: number;
      if (over.id in items || String(over.id).startsWith("zone-")) {
        // Dropping into empty zone
        newIndex = overItems.length;
      } else {
        const overIndex = findItemIndex(overItems, over.id as string);
        const isBelowOverItem =
          active.rect.current.translated &&
          active.rect.current.translated.top > over.rect.top + over.rect.height;
        newIndex = overIndex + (isBelowOverItem ? 1 : 0);
      }

      const newItems = {
        ...items,
        [activeContainer]: activeItems.filter(
          (item) => item.field !== active.id,
        ),
        [overContainer]: [
          ...overItems.slice(0, newIndex),
          activeItem,
          ...overItems.slice(newIndex),
        ],
      };
      setFormViewSettings(newItems);
    },
    [items, findContainer, findItemIndex, setFormViewSettings],
  );

  const onDragEnd = useCallback(
    (event: DragEndEvent) => {
      if (!event.over) {
        setActiveField(undefined);
        return;
      }

      const activeContainer = findContainer(event.active.id as string);
      const overContainer = findContainer(event.over.id as string);

      if (!activeContainer || !overContainer) {
        setActiveField(undefined);
        return;
      }

      // Reorder within same zone
      if (activeContainer === overContainer) {
        const activeIndex = findItemIndex(
          items[activeContainer],
          event.active.id as string,
        );
        const overIndex = findItemIndex(
          items[overContainer],
          event.over.id as string,
        );

        if (activeIndex !== overIndex) {
          const newItems = {
            ...items,
            [overContainer]: arrayMove(
              items[overContainer],
              activeIndex,
              overIndex,
            ),
          };

          setFormViewSettings(newItems);
        }
      }

      setActiveField(undefined);
    },
    [items, findContainer, findItemIndex, setFormViewSettings],
  );

  return {
    sensors,
    items,
    activeField,
    onDragStart,
    onDragOver,
    onDragEnd,
  };
};
