import { Search } from "lucide-react";
import { useMemo, useState } from "react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import { fieldTypesInfo } from "../../common";
import { fieldTypeGroups } from "../../field-type-groups";
import { IconChip } from "../../icon-chip";

import { useFieldsTab } from "./hooks";

import type { FieldType } from "fastschema";

const TypeButton = ({
  type,
  label,
  onClick,
}: {
  type: FieldType;
  label?: string;
  onClick: () => void;
}) => {
  const info = fieldTypesInfo[type];
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex h-10 cursor-pointer items-center gap-2 rounded-md border bg-transparent px-2 text-left text-sm",
        "text-foreground hover:bg-muted hover:border-ring/40 transition-colors",
      )}
    >
      <IconChip icon={info?.icon} />
      <span className="truncate">{label ?? info?.label ?? type}</span>
    </button>
  );
};

/**
 * Left "Field Types" column: a searchable, grouped palette. Clicking a scalar
 * type appends a field; relation/file open the field editor (see useFieldsTab).
 */
export const FieldTypesPalette = () => {
  const { appendFieldType } = useFieldsTab();
  const [query, setQuery] = useState("");

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return fieldTypeGroups;
    return fieldTypeGroups
      .map((g) => ({
        ...g,
        types: g.types.filter(
          (t) =>
            fieldTypesInfo[t]?.label.toLowerCase().includes(q) ||
            g.labels?.[t]?.toLowerCase().includes(q) ||
            t.toLowerCase().includes(q),
        ),
      }))
      .filter((g) => g.types.length > 0);
  }, [query]);

  return (
    <div className="bg-muted/40 flex flex-col rounded-lg border p-3">
      <div className="mb-3 px-1 text-sm font-semibold">Field Types</div>
      <div className="relative mb-3">
        <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search types..."
          className="bg-background h-9 pl-8"
        />
      </div>
      <div className="flex max-h-[540px] flex-col gap-3 overflow-y-auto pr-1">
        {groups.map((group) => (
          <div key={group.label}>
            <div className="text-muted-foreground mb-1.5 px-1 text-[11px] font-medium tracking-wide uppercase">
              {group.label}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {group.types.map((type) => (
                <TypeButton
                  key={type}
                  type={type}
                  label={group.labels?.[type]}
                  onClick={() => appendFieldType(type)}
                />
              ))}
            </div>
          </div>
        ))}
        {groups.length === 0 && (
          <div className="text-muted-foreground px-1 py-6 text-center text-sm">
            No field types found.
          </div>
        )}
      </div>
    </div>
  );
};
