import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { EyeOff, GripVertical } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { ButtonTooltip } from "@/components/fsui/fscommon/button-tooltip";

import { fieldTypesInfo } from "../../common";

import { ListFieldSettings } from "./field-settings";

import type { FieldDefinition } from "fastschema";

export type ListViewFieldSettings = {
  field: string;
  invisible?: boolean;
  sortable?: boolean;
  filterable?: boolean;
  max_width?: number;
};

export const SchemaListSelectedField = ({
  field,
  settings,
  onHide,
  onSettingsChange,
}: {
  field: FieldDefinition;
  settings?: ListViewFieldSettings;
  onHide?: () => void;
  onSettingsChange?: (settings: Partial<ListViewFieldSettings>) => void;
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: field.name,
    data: { field },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.9 : 1,
  };

  const Icon = fieldTypesInfo[field.type]?.icon;
  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
    >
      <Item
        variant="outline"
        size="sm"
        className={cn(
          "border-0 bg-white p-2",
          isDragging && "bg-yellow-100 shadow-lg",
        )}
        style={{
          boxShadow:
            "0 0 #0000, 0 0 #0000, 0px 2px 4px 0px rgba(0, 0, 0, 0.14), 0px 0px 2px 0px rgba(0, 0, 0, 0.12)",
        }}
      >
        <ItemMedia className="pl-1">
          <Tooltip>
            <TooltipTrigger>
              <Icon className="size-5" />
            </TooltipTrigger>
            <TooltipContent>
              <p>{field.type}</p>
            </TooltipContent>
          </Tooltip>
        </ItemMedia>
        <ItemContent>
          <ItemTitle>{field.label}</ItemTitle>
        </ItemContent>
        <ItemActions className="gap-0 select-none">
          <ButtonTooltip
            size="icon"
            type="button"
            variant="ghost"
            className="cursor-pointer"
            tooltip="Hide field"
            onClick={onHide}
            disabledTooltip="Cannot remove system field"
          >
            <EyeOff className="size-4" />
          </ButtonTooltip>

          <ListFieldSettings
            field={field}
            settings={settings}
            onSettingsChange={onSettingsChange}
          />

          <Button
            size="icon"
            type="button"
            variant="ghost"
            className="cursor-move"
            {...listeners}
          >
            <GripVertical className="size-4" />
          </Button>
        </ItemActions>
      </Item>
    </div>
  );
};
