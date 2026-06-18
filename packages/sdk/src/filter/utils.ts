import { CATEGORY_OPERATORS, OPERATORS } from "./operators";

import type {
  ExtendedFilterOperator,
  FieldTypeCategory,
  FilterCondition,
  FilterGroup,
  FilterState,
  OperatorOption,
} from "./types";
import type { FieldType, Filter } from "../types";

/** Check if item is a FilterCondition */
export function isFilterCondition(
  item: FilterCondition | FilterGroup,
): item is FilterCondition {
  return item.type === "condition";
}

/** Check if item is a FilterGroup */
export function isFilterGroup(
  item: FilterCondition | FilterGroup,
): item is FilterGroup {
  return item.type === "group";
}

/**
 * Check if a condition has a valid value
 */
export function hasValidValue(condition: FilterCondition): boolean {
  const { operator, value } = condition;

  // $null doesn't require a traditional value
  if (operator === "$null") {
    return true;
  }

  // $between needs an array with 2 values
  if (operator === "$between") {
    return Array.isArray(value) && value.length === 2;
  }

  // Array operators need non-empty arrays
  if (operator === "$in" || operator === "$nin") {
    return Array.isArray(value) && value.length > 0;
  }

  // Other operators need a defined value
  return value !== undefined && value !== null && value !== "";
}

/**
 * Check if conditions can be flattened (no nested logical operators and no duplicate fields)
 */
export function canFlatten(conditions: Filter[]): boolean {
  const fields = new Set<string>();

  for (const condition of conditions) {
    const keys = Object.keys(condition);

    // Has logical operator - can't flatten
    if (keys.includes("$and") || keys.includes("$or")) {
      return false;
    }

    // Check for duplicate fields
    for (const key of keys) {
      if (fields.has(key)) {
        return false;
      }
      fields.add(key);
    }
  }

  return true;
}

function countGroupFilters(group: FilterGroup): number {
  let count = 0;

  for (const item of group.conditions) {
    if (isFilterCondition(item)) {
      if (item.enabled && hasValidValue(item)) {
        count++;
      }
    } else if (isFilterGroup(item)) {
      count += countGroupFilters(item);
    }
  }

  return count;
}

/**
 * Count active filters in state
 */
export function countActiveFilters(state: FilterState): number {
  return countGroupFilters(state.root);
}

/** Map field types to categories */
export function getFieldTypeCategory(type: FieldType): FieldTypeCategory {
  switch (type) {
    case "string":
    case "text":
    case "uuid": {
      return "text";
    }
    case "int":
    case "int8":
    case "int16":
    case "int32":
    case "int64":
    case "uint":
    case "uint8":
    case "uint16":
    case "uint32":
    case "uint64":
    case "float32":
    case "float64": {
      return "number";
    }
    case "bool": {
      return "boolean";
    }
    case "time": {
      return "datetime";
    }
    case "enum": {
      return "enum";
    }
    case "relation":
    case "file": {
      return "relation";
    }
    case "json":
    case "bytes": {
      return "json";
    }
    default: {
      return "unknown";
    }
  }
}

/** Get operators for a specific field type */
export function getOperatorsForFieldType(
  fieldType: FieldType,
  isCustomField?: boolean,
): OperatorOption[] {
  // Custom fields get all operators
  if (isCustomField) {
    const operatorKeys = CATEGORY_OPERATORS["custom"];
    return operatorKeys.map((key) => OPERATORS[key]);
  }
  const category = getFieldTypeCategory(fieldType);
  const operatorKeys = CATEGORY_OPERATORS[category];
  return operatorKeys.map((key) => OPERATORS[key]);
}

/** Get default operator for a field type */
export function getDefaultOperatorForFieldType(
  fieldType: FieldType,
  isCustomField?: boolean,
): ExtendedFilterOperator {
  // Custom fields default to equals
  if (isCustomField) {
    return "$eq";
  }
  const category = getFieldTypeCategory(fieldType);
  switch (category) {
    case "text": {
      return "$containsfold";
    }
    case "number": {
      return "$eq";
    }
    case "boolean": {
      return "$eq";
    }
    case "datetime": {
      return "$eq";
    }
    case "enum": {
      return "$in";
    }
    case "relation": {
      return "$in";
    }
    default: {
      return "$eq";
    }
  }
}

/**
 * Generate a short unique ID for filter items. Uses crypto's UUID for strong
 * entropy when available, falling back to Math.random on runtimes without it.
 */
export const generateId = (): string => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID().slice(0, 8);
  }
  return Math.random().toString(36).substring(2, 10);
};
