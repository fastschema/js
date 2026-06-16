import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { restrictToParentElement } from "@dnd-kit/modifiers";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useStore } from "@tanstack/react-form";

import { SortableEnumItem } from "./item";

import type { UseFormReturnOnChangeType } from "@/components/fsui/fsform/fsform";
import type { fieldDefinitionSchema } from "fastschema";

export const generateId = () =>
  `enum-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

export const EnumsDnd = ({
  form,
}: {
  form: UseFormReturnOnChangeType<typeof fieldDefinitionSchema>;
}) => {
  const enums = useStore(form.store, (state) => state.values.enums) || [];
  const itemsWithIds = (enums || []).map((item) => {
    if (!item.id) {
      const newId = generateId();
      const updatedItems = (enums || []).map((i) =>
        i === item ? { ...i, id: newId } : i,
      );
      // Use queueMicrotask to avoid updating during render
      queueMicrotask(() => form.setFieldValue("enums", updatedItems));
      return { ...item, id: newId };
    }
    return item;
  });
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 2,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (active.id !== over?.id && over?.id) {
      const itemIds = enums.map((item) => item.id);
      const oldIndex = itemIds.indexOf(active?.id as string);
      const newIndex = itemIds.indexOf(over?.id as string);

      if (oldIndex !== -1 && newIndex !== -1) {
        const newItems = arrayMove(enums, oldIndex, newIndex);
        form.setFieldValue("enums", newItems);
      }
    }
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      modifiers={[restrictToParentElement]}
      onDragEnd={handleDragEnd}
    >
      <SortableContext
        items={itemsWithIds.map((item) => item.id as string)}
        strategy={verticalListSortingStrategy}
      >
        {itemsWithIds.map((item, i) => {
          return (
            <SortableEnumItem
              key={item.id}
              form={form}
              item={item}
              index={i}
            />
          );
        })}
      </SortableContext>
    </DndContext>
  );
};
