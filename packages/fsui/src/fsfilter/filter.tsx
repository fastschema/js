
import { ListFilterPlusIcon, Plus, RotateCcw } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { FsDialog } from "@/components/fsui/fscommon/dialog";

import { FilterGroupComponent } from "./filter-group";
import { useContentFilter } from "./hooks/use-content-filter";

import type { Filter as FilterType, SchemaDefinition } from "fastschema";

export interface FsFilterProps {
  schema: SchemaDefinition;
  value?: FilterType;
  disabled?: boolean;
  className?: string;
  storageKey?: string;
  allowCustomFields?: boolean;
  persist?: "localStorage" | "none";
  iconOnly?: boolean;
  onChange?: (filter: FilterType | undefined) => void;
}

export function FsFilter({
  schema,
  value,
  disabled = false,
  className,
  storageKey,
  allowCustomFields = true,
  persist = "none",
  iconOnly,
  onChange,
}: FsFilterProps) {
  const {
    state,
    setState,
    resetFilter,
    applyFilter,
    activeFilterCount,
    fieldOptions,
    isOpen,
    setIsOpen,
    addCondition,
    addGroup,
  } = useContentFilter({
    schemaDefinition: schema,
    storageKey,
    initialFilter: value,
    includeRelationFields: true,
    allowCustomFields,
    persist,
    onChange,
  });

  return (
    <FsDialog
      trigger={
        <Button
          variant="outline"
          size="sm"
          className={cn("gap-2 border-dashed", className)}
          disabled={disabled}
        >
          <ListFilterPlusIcon />
          {!iconOnly && <span>Filter</span>}
          {activeFilterCount > 0 && (
            <Badge
              variant="secondary"
              className="h-5 min-w-5 px-1 text-xs"
            >
              {activeFilterCount}
            </Badge>
          )}
        </Button>
      }
      title={
        <Button
          type="button"
          size="sm"
          variant="outline"
        >
          Filter Records
        </Button>
      }
      open={isOpen}
      onOpenChange={setIsOpen}
      actions={{
        left: (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8"
                onClick={addCondition}
                disabled={disabled}
              >
                <Plus className="mr-1 h-4 w-4" />
                Add filter
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8"
                onClick={addGroup}
                disabled={disabled}
              >
                <Plus className="mr-1 h-4 w-4" />
                Add group
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={resetFilter}
                disabled={disabled || activeFilterCount === 0}
                className="gap-2 border-dashed"
              >
                <RotateCcw className="h-4 w-4" />
                Reset
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={applyFilter}
                disabled={disabled}
              >
                Apply filters
              </Button>
            </div>
          </div>
        ),
      }}
    >
      <div className="flex-1 overflow-auto p-3">
        <div className="min-w-fit">
          <FilterGroupComponent
            group={state.root}
            fieldOptions={fieldOptions}
            onChange={(root) => setState({ root })}
            disabled={disabled}
            showGroupControls={false}
          />
        </div>
      </div>
    </FsDialog>
  );
}
