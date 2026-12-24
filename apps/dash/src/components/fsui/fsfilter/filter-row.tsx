import {
  getDefaultOperatorForFieldType,
  getOperatorsForFieldType,
  type FieldOption,
  type FilterCondition,
  type OperatorOption,
} from "fastschema";
import { Trash2 } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

import { FieldSelect } from "./field-select";
import { FilterValueInput } from "./filter-value-input";
import { OperatorSelect } from "./operator-select";

export interface FilterRowProps {
  condition: FilterCondition;
  fieldOptions: FieldOption[];
  showLogicalOperator: boolean;
  logicalOperator: "$and" | "$or";
  onLogicalOperatorChange?: (op: "$and" | "$or") => void;
  onChange: (condition: FilterCondition) => void;
  onRemove: () => void;
  isFirst: boolean;
  error?: string;
  disabled?: boolean;
  className?: string;
}

export function FilterRow({
  condition,
  fieldOptions,
  showLogicalOperator,
  logicalOperator,
  onLogicalOperatorChange,
  onChange,
  onRemove,
  isFirst,
  error,
  disabled = false,
  className,
}: FilterRowProps) {
  // Track custom field option separately
  const [customFieldOption, setCustomFieldOption] =
    useState<FieldOption | null>(null);

  // Find current field option (from options or custom)
  const currentFieldOption = useMemo(() => {
    // First check if we have a custom field option that matches
    if (customFieldOption && customFieldOption.value === condition.fieldPath) {
      return customFieldOption;
    }
    // Otherwise look in the provided options
    return fieldOptions.find((f) => f.value === condition.fieldPath);
  }, [fieldOptions, condition.fieldPath, customFieldOption]);

  // Get available operators for selected field
  const operatorOptions = useMemo(() => {
    if (!currentFieldOption) {
      return [];
    }
    return getOperatorsForFieldType(
      currentFieldOption.fieldDef.type,
      currentFieldOption.isCustomField,
    );
  }, [currentFieldOption]);

  // Handle field change
  const handleFieldChange = (fieldPath: string, fieldOption: FieldOption) => {
    // If it's a custom field, save it
    if (fieldOption.isCustomField) {
      setCustomFieldOption(fieldOption);
    } else {
      setCustomFieldOption(null);
    }

    const defaultOperator = getDefaultOperatorForFieldType(
      fieldOption.fieldDef.type,
      fieldOption.isCustomField,
    );
    onChange({
      ...condition,
      fieldPath,
      operator: defaultOperator,
      value: undefined, // Reset value when field changes
    });
  };

  // Handle operator change
  const handleOperatorChange = (
    operator: FilterCondition["operator"],
    _option: OperatorOption,
  ) => {
    // Reset value when switching between single/array/range operators
    const currentOp = operatorOptions.find(
      (o: OperatorOption) => o.value === condition.operator,
    );
    const newOp = operatorOptions.find(
      (o: OperatorOption) => o.value === operator,
    );

    const shouldResetValue =
      currentOp?.valueCount !== newOp?.valueCount ||
      currentOp?.isArrayOperator !== newOp?.isArrayOperator;

    onChange({
      ...condition,
      operator,
      value: shouldResetValue ? undefined : condition.value,
    });
  };

  // Handle value change
  const handleValueChange = (value: FilterCondition["value"]) => {
    onChange({
      ...condition,
      value,
    });
  };

  return (
    <div
      className={cn(
        "bg-muted/30 @container flex flex-wrap items-center gap-2 rounded-md border p-2",
        error && "border-destructive",
        className,
      )}
    >
      {/* Logical operator or "Where" label */}
      <div className="flex-shrink-0">
        {isFirst ? (
          <span className="text-muted-foreground flex h-8 w-19 items-center justify-start pl-1 text-sm">
            Where
          </span>
        ) : showLogicalOperator ? (
          <Select
            value={logicalOperator}
            onValueChange={(v) =>
              onLogicalOperatorChange?.(v as "$and" | "$or")
            }
            disabled={disabled}
          >
            <SelectTrigger
              aria-label="Combine with"
              className="h-8 w-19"
              size="sm"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="$and">And</SelectItem>
              <SelectItem value="$or">Or</SelectItem>
            </SelectContent>
          </Select>
        ) : (
          <span className="text-muted-foreground flex h-8 w-19 items-center justify-start pl-1 text-sm">
            {logicalOperator === "$or" ? "Or" : "And"}
          </span>
        )}
      </div>

      {/* Field select */}
      <FieldSelect
        value={condition.fieldPath}
        onChange={handleFieldChange}
        options={fieldOptions}
        disabled={disabled}
        className="min-w-0 flex-1 @xl:w-[120px] @xl:flex-none"
      />

      {/* Operator select */}
      <OperatorSelect
        value={condition.operator}
        onChange={handleOperatorChange}
        options={operatorOptions}
        disabled={disabled || !condition.fieldPath}
        className="order-1 w-full @xl:order-none @xl:w-[175px]"
      />

      {/* Value input, on a line of its own where the row is narrow */}
      <div className="order-2 w-full min-w-0 @xl:order-none @xl:w-auto @xl:flex-1">
        {currentFieldOption ? (
          <FilterValueInput
            fieldDef={currentFieldOption.fieldDef}
            operator={condition.operator}
            value={condition.value}
            onChange={handleValueChange}
            disabled={disabled || !condition.fieldPath}
            isCustomField={currentFieldOption.isCustomField}
          />
        ) : (
          <div className="border-muted-foreground/30 flex h-8 items-center justify-center rounded-md border border-dashed">
            <span className="text-muted-foreground text-xs">
              Select a field first
            </span>
          </div>
        )}
        {error && (
          <p
            role="alert"
            className="text-destructive mt-1 text-xs"
          >
            {error}
          </p>
        )}
      </div>

      {/* Remove button */}
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="text-muted-foreground hover:text-destructive h-8 w-8 flex-shrink-0"
        aria-label="Remove filter"
        onClick={onRemove}
        disabled={disabled}
      >
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  );
}
