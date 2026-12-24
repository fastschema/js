
import {
  getFieldTypeCategory,
  type Entity,
  type ExtendedFilterOperator,
  type FieldDefinition,
  type FieldTypeCategory,
  type FilterValue,
  type RelationFieldDefinition,
} from "fastschema";

import { RelationPicker } from "@/components/fsui/fspage-content-list";

import {
  BooleanInput,
  DateRangePicker,
  DateTimePicker,
  EnumSelect,
  JsonInput,
  MultiValueInput,
  NullInput,
  NumberInput,
  NumberRangeInput,
  TextInput,
} from "./value-inputs";

/** Partial field definition that includes required fields for filter value input */
export type PartialFieldDefinition = Partial<FieldDefinition> & {
  name: string;
  type: string;
};

export interface FilterValueInputProps {
  fieldDef: PartialFieldDefinition;
  operator: ExtendedFilterOperator;
  value?: FilterValue;
  onChange?: (value: FilterValue) => void;
  disabled?: boolean;
  className?: string;
  isCustomField?: boolean;
}

/** A filter from the URL has its dates as strings. */
const toDate = (value: unknown): Date | undefined => {
  if (!value) return undefined;
  const date = new Date(value as string | Date);
  return Number.isNaN(date.getTime()) ? undefined : date;
};

function renderBetweenInput(
  category: FieldTypeCategory,
  fieldDef: PartialFieldDefinition,
  value: FilterValue,
  onChange?: (value: FilterValue) => void,
  disabled?: boolean,
  className?: string,
) {
  const rangeValue = Array.isArray(value) ? value : [undefined, undefined];

  switch (category) {
    case "number": {
      return (
        <NumberRangeInput
          value={rangeValue as [number | undefined, number | undefined]}
          onChange={(v) => onChange?.(v as FilterValue)}
          disabled={disabled}
          className={className}
          allowFloat={["float32", "float64"].includes(fieldDef.type)}
        />
      );
    }
    case "datetime": {
      return (
        <DateRangePicker
          value={[toDate(rangeValue[0]), toDate(rangeValue[1])]}
          onChange={(v) => onChange?.(v as FilterValue)}
          disabled={disabled}
          className={className}
          showTime
        />
      );
    }
    default: {
      // Fallback to number range for unsupported types
      return (
        <NumberRangeInput
          value={rangeValue as [number | undefined, number | undefined]}
          onChange={(v) => onChange?.(v as FilterValue)}
          disabled={disabled}
          className={className}
        />
      );
    }
  }
}

function renderArrayInput(
  category: FieldTypeCategory,
  fieldDef: PartialFieldDefinition,
  value: FilterValue,
  onChange?: (value: FilterValue) => void,
  disabled?: boolean,
  className?: string,
) {
  const arrayValue = Array.isArray(value) ? value : [];

  switch (category) {
    case "enum": {
      return (
        <EnumSelect
          value={arrayValue as string[]}
          onChange={(v) => onChange?.(v as FilterValue)}
          options={fieldDef.enums || []}
          multiple
          disabled={disabled}
          className={className}
        />
      );
    }
    case "relation": {
      return (
        <RelationPicker
          schemaName={fieldDef.relation?.schema || ""}
          relationField={fieldDef as unknown as RelationFieldDefinition}
          value={arrayValue as unknown as Entity[]}
          onSelectionChange={(v) => onChange?.(v as unknown as FilterValue)}
          multiple
          disabled={disabled}
          className={className}
        />
      );
    }
    case "number": {
      return (
        <MultiValueInput
          value={arrayValue as number[]}
          onChange={(v) => onChange?.(v as FilterValue)}
          type="number"
          disabled={disabled}
          className={className}
        />
      );
    }
    default: {
      return (
        <MultiValueInput
          value={arrayValue as string[]}
          onChange={(v) => onChange?.(v as FilterValue)}
          type="text"
          disabled={disabled}
          className={className}
        />
      );
    }
  }
}

function renderSingleInput(
  category: FieldTypeCategory,
  fieldDef: PartialFieldDefinition,
  value: FilterValue,
  onChange?: (value: FilterValue) => void,
  disabled?: boolean,
  className?: string,
) {
  switch (category) {
    case "text": {
      return (
        <TextInput
          value={value as string}
          onChange={(v) => onChange?.(v)}
          disabled={disabled}
          className={className}
        />
      );
    }
    case "number": {
      return (
        <NumberInput
          value={value as number}
          onChange={(v) => onChange?.(v)}
          disabled={disabled}
          className={className}
          allowFloat={["float32", "float64"].includes(fieldDef.type)}
        />
      );
    }
    case "boolean": {
      return (
        <BooleanInput
          value={value as boolean}
          onChange={(v) => onChange?.(v)}
          disabled={disabled}
          className={className}
        />
      );
    }
    case "datetime": {
      return (
        <DateTimePicker
          value={toDate(value)}
          onChange={(v) => onChange?.(v)}
          disabled={disabled}
          className={className}
          showTime
        />
      );
    }
    case "enum": {
      return (
        <EnumSelect
          value={value as string}
          onChange={(v) => onChange?.(Array.isArray(v) ? v[0] : v)}
          options={fieldDef.enums || []}
          multiple={false}
          disabled={disabled}
          className={className}
        />
      );
    }
    case "relation": {
      return (
        <RelationPicker
          schemaName={fieldDef.relation?.schema || ""}
          relationField={fieldDef as unknown as RelationFieldDefinition}
          value={(value ? [{ id: value }] : []) as Entity[]}
          onSelectionChange={(v) => onChange?.(v[0]?.id)}
          multiple={false}
          disabled={disabled}
          className={className}
        />
      );
    }
    default: {
      return (
        <TextInput
          value={String(value ?? "")}
          onChange={(v) => onChange?.(v)}
          disabled={disabled}
          className={className}
        />
      );
    }
  }
}

export function FilterValueInput({
  fieldDef,
  operator,
  value,
  onChange,
  disabled = false,
  className,
  isCustomField = false,
}: FilterValueInputProps) {
  const category = getFieldTypeCategory(fieldDef.type);

  // Handle $null operator - special case
  if (operator === "$null") {
    return (
      <NullInput
        value={value as boolean}
        onChange={(v) => onChange?.(v)}
        disabled={disabled}
        className={className}
      />
    );
  }

  // Custom fields always use JSON input for flexibility
  if (isCustomField) {
    return (
      <JsonInput
        value={value}
        onChange={(v) => onChange?.(v)}
        disabled={disabled}
        className={className}
        placeholder={
          operator === "$in" || operator === "$nin"
            ? '["a", "b"] or [1, 2]'
            : operator === "$between"
              ? "[min, max]"
              : '"text", 123, true'
        }
      />
    );
  }

  // Handle $between operator
  if (operator === "$between") {
    return renderBetweenInput(
      category,
      fieldDef,
      value,
      onChange,
      disabled,
      className,
    );
  }

  // Handle array operators ($in, $nin)
  if (operator === "$in" || operator === "$nin") {
    return renderArrayInput(
      category,
      fieldDef,
      value,
      onChange,
      disabled,
      className,
    );
  }

  // Handle single value operators
  return renderSingleInput(
    category,
    fieldDef,
    value,
    onChange,
    disabled,
    className,
  );
}
