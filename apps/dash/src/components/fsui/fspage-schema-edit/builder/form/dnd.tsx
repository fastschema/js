import {
  DndContext,
  closestCenter,
  DragOverlay,
  MeasuringStrategy,
} from "@dnd-kit/core";
import { restrictToWindowEdges } from "@dnd-kit/modifiers";

import { FieldPlaceholder } from "../../common";

import { useSchemaFormViewDnd } from "./hooks";
import { SchemaEditZone } from "./zone";

import type { SchemaViewType } from "@/components/fsui/fscommon";

export const SchemaFormViewDnd = <
  TView extends SchemaViewType<Record<string, string>>,
>({
  view,
}: {
  view: TView;
}) => {
  type ZoneKeys = keyof typeof view.zones;

  const { sensors, activeField, onDragStart, onDragOver, onDragEnd } =
    useSchemaFormViewDnd({ view });

  const zones = {} as Record<ZoneKeys, React.ReactNode>;
  for (const zoneId in view.zones) {
    if (Object.prototype.hasOwnProperty.call(view.zones, zoneId)) {
      zones[zoneId] = (
        <SchemaEditZone
          key={zoneId}
          zoneId={zoneId}
          view={view}
        />
      );
    }
  }

  if (!view) {
    return <div>No view selected.</div>;
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      modifiers={[restrictToWindowEdges]}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      measuring={{
        droppable: {
          strategy: MeasuringStrategy.Always,
        },
      }}
    >
      {view.render({ zones })}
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
  );
};
