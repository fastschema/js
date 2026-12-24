import {
  createFilterCondition,
  createFilterGroup,
  isFilterCondition,
  isFilterGroup,
  type FieldOption,
  type FilterCondition,
  type FilterGroup,
} from "fastschema";
import { Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

import { FilterRow } from "./filter-row";

export interface FilterGroupComponentProps {
  group: FilterGroup;
  fieldOptions: FieldOption[];
  /** Messages for incomplete conditions, by condition ID. */
  errors?: Record<string, string>;
  depth?: number;
  onChange: (group: FilterGroup) => void;
  onRemove?: () => void;
  disabled?: boolean;
  className?: string;
  showGroupControls?: boolean;
}

export function FilterGroupComponent({
  group,
  fieldOptions,
  errors,
  depth = 0,
  onChange,
  onRemove,
  disabled = false,
  className,
  showGroupControls = true,
}: FilterGroupComponentProps) {
  // Add a new condition to this group
  const handleAddCondition = () => {
    const newCondition = createFilterCondition();
    onChange({
      ...group,
      conditions: [...group.conditions, newCondition],
    });
  };

  // Add a nested group
  const handleAddGroup = () => {
    const newGroup = createFilterGroup(
      group.logicalOperator === "$and" ? "$or" : "$and",
    );
    onChange({
      ...group,
      conditions: [...group.conditions, newGroup],
    });
  };

  // Update a condition at index
  const handleUpdateCondition = (
    index: number,
    updatedCondition: FilterCondition,
  ) => {
    const newConditions = [...group.conditions];
    newConditions[index] = updatedCondition;
    onChange({
      ...group,
      conditions: newConditions,
    });
  };

  // Update a nested group at index
  const handleUpdateGroup = (index: number, updatedGroup: FilterGroup) => {
    const newConditions = [...group.conditions];
    newConditions[index] = updatedGroup;
    onChange({
      ...group,
      conditions: newConditions,
    });
  };

  // Remove a condition/group at index
  const handleRemove = (index: number) => {
    const newConditions = group.conditions.filter((_, i) => i !== index);
    onChange({
      ...group,
      conditions: newConditions,
    });
  };

  // Change logical operator
  const handleLogicalOperatorChange = (op: "$and" | "$or") => {
    onChange({
      ...group,
      logicalOperator: op,
    });
  };

  const isNested = depth > 0;

  return (
    <div
      className={cn(
        "space-y-2",
        isNested &&
          "border-muted-foreground/30 bg-muted/20 rounded-lg border border-dashed p-3",
        className,
      )}
    >
      {/* Group header for nested groups */}
      {isNested && showGroupControls && (
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Select
              value={group.logicalOperator}
              onValueChange={(v) =>
                handleLogicalOperatorChange(v as "$and" | "$or")
              }
              disabled={disabled}
            >
              <SelectTrigger
                aria-label="Combine with"
                className="h-8 w-18 text-xs"
                size="sm"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="$and">And</SelectItem>
                <SelectItem value="$or">Or</SelectItem>
              </SelectContent>
            </Select>
            <span className="text-muted-foreground text-sm font-medium">
              {group.logicalOperator === "$and" ? "All" : "Any"} Of
            </span>
          </div>
          {onRemove && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-destructive"
              aria-label="Remove group"
              onClick={onRemove}
              disabled={disabled}
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          )}
        </div>
      )}

      {/* Conditions and nested groups */}
      <div className="space-y-2">
        {group.conditions.map((item, index) => {
          if (isFilterCondition(item)) {
            return (
              <FilterRow
                key={item.id}
                condition={item}
                fieldOptions={fieldOptions}
                error={errors?.[item.id]}
                showLogicalOperator={!isNested && index === 1}
                logicalOperator={group.logicalOperator}
                onLogicalOperatorChange={handleLogicalOperatorChange}
                onChange={(updated) => handleUpdateCondition(index, updated)}
                onRemove={() => handleRemove(index)}
                isFirst={index === 0 && !isNested}
                disabled={disabled}
              />
            );
          }

          if (isFilterGroup(item)) {
            return (
              <FilterGroupComponent
                key={item.id}
                group={item}
                fieldOptions={fieldOptions}
                errors={errors}
                depth={depth + 1}
                onChange={(updated) => handleUpdateGroup(index, updated)}
                onRemove={() => handleRemove(index)}
                disabled={disabled}
              />
            );
          }

          return null;
        })}
      </div>

      {/* Add buttons */}
      {showGroupControls && (
        <div className="flex items-center gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8"
            onClick={handleAddCondition}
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
            onClick={handleAddGroup}
            disabled={disabled}
          >
            <Plus className="mr-1 h-4 w-4" />
            Add group
          </Button>
        </div>
      )}

      {/* Empty state */}
      {group.conditions.length === 0 && (
        <div className="text-muted-foreground flex items-center justify-center py-6 text-sm">
          No filters added. Click &quot;Add filter&quot; to get started.
        </div>
      )}
    </div>
  );
}
