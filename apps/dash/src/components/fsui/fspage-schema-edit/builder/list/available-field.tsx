import { Plus } from "lucide-react";

import { ButtonTooltip } from "@/components/fsui/fscommon/button-tooltip";

import { FieldIconChip } from "../../icon-chip";

import type { FieldDefinition } from "fastschema";

export const SchemaListAvailableField = ({
  field,
  onShow,
}: {
  field: FieldDefinition;
  onShow?: () => void;
}) => (
  <div className="bg-card flex h-12 items-center gap-3 rounded-lg border px-3">
    <FieldIconChip field={field} />
    <span className="flex-1 truncate text-sm">{field.label || field.name}</span>
    <ButtonTooltip
      size="icon"
      type="button"
      variant="ghost"
      className="size-8 cursor-pointer"
      tooltip="Add to display"
      onClick={onShow}
    >
      <Plus className="size-4" />
    </ButtonTooltip>
  </div>
);
