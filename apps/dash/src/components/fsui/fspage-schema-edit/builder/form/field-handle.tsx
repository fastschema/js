import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Eye, EyeOff, GripVertical, Pencil, Trash2 } from "lucide-react";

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
import { PopConfirm } from "@/components/fsui/fscommon/pop-confirm";

import { fieldTypesInfo } from "../../common";
import { editingFieldStore } from "../../store";

import type { FieldDefinition, ZoneFieldSettings } from "fastschema";

export const SchemaFormFieldHandle = ({
  field,
  zoneFieldSettings,
  hiddenFields = [],
  setFieldHidden,
  removeField,
}: {
  field: FieldDefinition;
  zoneFieldSettings?: ZoneFieldSettings;
  hiddenFields?: string[];
  setFieldHidden?: (fieldName: string, hidden: boolean) => void;
  removeField?: (fieldName: string) => void;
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
    data: { field, zoneFieldSettings },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.9 : 1,
  };

  const Icon = fieldTypesInfo[field.type]?.icon;
  const isHidden = hiddenFields.includes(field.name);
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
          <PopConfirm
            onConfirm={() => removeField?.(field.name)}
            description="This action cannot be undone."
          >
            <ButtonTooltip
              size="icon"
              type="button"
              variant="ghost"
              className="cursor-pointer"
              disabled={field.is_system_field}
              tooltip="Remove field"
              disabledTooltip="Cannot remove system field"
            >
              <Trash2 className="size-4" />
            </ButtonTooltip>
          </PopConfirm>

          <ButtonTooltip
            size="icon"
            type="button"
            variant="ghost"
            className="cursor-pointer"
            disabled={field.immutable}
            onClick={() => setFieldHidden?.(field.name, !isHidden)}
            tooltip={isHidden ? "Show field" : "Hide field"}
            disabledTooltip="Cannot show immutable field"
          >
            {field.immutable || isHidden ? (
              <Eye className="size-4" />
            ) : (
              <EyeOff className="size-4" />
            )}
          </ButtonTooltip>

          <ButtonTooltip
            size="icon"
            type="button"
            variant="ghost"
            className="cursor-pointer"
            disabled={field.is_system_field}
            onClick={() => {
              editingFieldStore.setState({ field });
            }}
            tooltip="Edit field"
            disabledTooltip="Cannot edit system field"
          >
            <Pencil className="size-4" />
          </ButtonTooltip>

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
