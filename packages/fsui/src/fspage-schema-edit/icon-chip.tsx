import { Lock } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

import { fieldTypesInfo } from "./common";

import type { FieldDefinition } from "fastschema";

/**
 * Uniform leading glyph used for every field/type row across all tabs. Keeping
 * one chip size (28px, muted background) is what makes the lists read as a
 * single system instead of a pile of bare icons at different sizes.
 */
export const IconChip = ({
  icon: Icon,
  className,
  muted,
}: {
  icon?: React.ComponentType<{ className?: string }>;
  className?: string;
  muted?: boolean;
}) => (
  <span
    className={cn(
      "grid size-7 shrink-0 place-items-center rounded-md",
      muted
        ? "bg-muted/60 text-muted-foreground/70"
        : "bg-muted text-foreground",
      className,
    )}
  >
    {Icon ? <Icon className="size-3.5" /> : null}
  </span>
);

/** Convenience chip that resolves the glyph from a field's type. */
export const FieldIconChip = ({
  field,
  muted,
}: {
  field: FieldDefinition;
  muted?: boolean;
}) => (
  <IconChip
    icon={fieldTypesInfo[field.type]?.icon}
    muted={muted}
  />
);

/** Monospace badge for the field's raw type, matching the identifier styling. */
export const TypeBadge = ({ type }: { type: FieldDefinition["type"] }) => (
  <Badge
    variant="secondary"
    className="text-muted-foreground font-mono text-[11px] font-normal"
  >
    {fieldTypesInfo[type]?.label ?? type}
  </Badge>
);

/** Small lock + "system" pill shown on read-only, server-managed fields. */
export const SystemTag = () => (
  <span className="text-muted-foreground inline-flex items-center gap-1 text-xs">
    <Lock className="size-3" />
    system
  </span>
);
