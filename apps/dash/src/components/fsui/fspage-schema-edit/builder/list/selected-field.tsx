import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Eye, EyeOff, GripVertical, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { ButtonTooltip } from "@/components/fsui/fscommon/button-tooltip";

import { FieldIconChip } from "../../icon-chip";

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
  onToggleVisible,
  onRemove,
}: {
  field: FieldDefinition;
  settings?: ListViewFieldSettings;
  onToggleVisible?: (visible: boolean) => void;
  onRemove?: () => void;
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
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
    opacity: isDragging ? 0.6 : 1,
  };

  const isHidden = Boolean(settings?.invisible);
  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "group bg-card flex h-12 items-center gap-3 rounded-lg border px-3",
        isDragging && "shadow-md ring-1 ring-black/5",
      )}
    >
      <FieldIconChip
        field={field}
        muted={isHidden}
      />
      <span
        className={cn(
          "flex-1 truncate text-sm",
          isHidden && "text-muted-foreground line-through",
        )}
      >
        {field.label || field.name}
      </span>

      <ButtonTooltip
        size="icon"
        type="button"
        variant="ghost"
        className="size-8 cursor-pointer"
        tooltip={isHidden ? "Show column" : "Hide column"}
        onClick={() => onToggleVisible?.(isHidden)}
      >
        {isHidden ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </ButtonTooltip>

      <ButtonTooltip
        size="icon"
        type="button"
        variant="ghost"
        className="text-muted-foreground hover:text-destructive size-8 cursor-pointer"
        tooltip="Remove from list"
        onClick={onRemove}
      >
        <X className="size-4" />
      </ButtonTooltip>

      <button
        ref={setActivatorNodeRef}
        type="button"
        {...attributes}
        {...listeners}
        aria-label={`Move ${field.label || field.name}`}
        className="text-muted-foreground/60 cursor-grab touch-none active:cursor-grabbing"
      >
        <GripVertical className="size-4" />
      </button>
    </div>
  );
};
