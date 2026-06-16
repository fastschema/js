import {
  createEmptyFilterState,
  createFilterCondition,
  createFilterGroup,
} from "./filter";

import type { Filter } from "../types";
import type {
  ExtendedFilterOperator,
  FieldOption,
  FilterCondition,
  FilterGroup,
  FilterState,
} from "./types";

/**
 * Parse a single field condition from FastSchema filter
 */
function parseFieldCondition(
  fieldPath: string,
  fieldValue: unknown,
  fields: FieldOption[],
): FilterCondition | null {
  // Simple equality check: { field: value }
  if (
    typeof fieldValue !== "object" ||
    fieldValue === null ||
    fieldValue instanceof Date
  ) {
    return createFilterCondition(fieldPath, "$eq", fieldValue);
  }

  // Object with operator: { field: { $op: value } }
  const valueObj = fieldValue as Record<string, unknown>;
  const operators = Object.keys(valueObj);

  // Handle combined $gte + $lte as $between
  if (operators.includes("$gte") && operators.includes("$lte")) {
    const field = fields.find((f) => f.value === fieldPath);
    if (field) {
      const numericOrDateTypes = [
        "datetime",
        "time",
        "int",
        "float",
        "uint",
        "int8",
        "int16",
        "int32",
        "int64",
        "uint8",
        "uint16",
        "uint32",
        "uint64",
        "float32",
        "float64",
      ];
      if (numericOrDateTypes.includes(field.type)) {
        return createFilterCondition(fieldPath, "$between", [
          valueObj.$gte,
          valueObj.$lte,
        ]);
      }
    }
  }

  // Single operator
  if (operators.length === 1) {
    const operator = operators[0] as ExtendedFilterOperator;
    const value = valueObj[operator];
    return createFilterCondition(fieldPath, operator, value);
  }

  // Multiple operators on same field - create individual conditions
  // This shouldn't happen often, but handle it gracefully
  return createFilterCondition(
    fieldPath,
    operators[0] as ExtendedFilterOperator,
    valueObj[operators[0]],
  );
}

/**
 * Parse a FastSchema filter object into FilterState conditions
 */
function parseFilterObject(
  filter: Filter,
  fields: FieldOption[],
): (FilterCondition | FilterGroup)[] {
  const result: (FilterCondition | FilterGroup)[] = [];

  for (const key of Object.keys(filter)) {
    const value = filter[key];

    // Logical operators
    if (key === "$and" || key === "$or") {
      if (Array.isArray(value)) {
        const conditions: (FilterCondition | FilterGroup)[] = [];
        for (const item of value) {
          const parsed = parseFilterObject(item as Filter, fields);
          conditions.push(...parsed);
        }
        if (conditions.length > 0) {
          result.push(createFilterGroup(key, conditions));
        }
      }
      continue;
    }

    // Field condition
    const condition = parseFieldCondition(key, value, fields);
    if (condition) {
      result.push(condition);
    }
  }

  return result;
}

/**
 * Parse FastSchema filter to FilterState
 */
export function parseFilterToState(
  filter: Filter | undefined | null,
  fields: FieldOption[],
): FilterState {
  if (!filter || Object.keys(filter).length === 0) {
    return createEmptyFilterState();
  }

  const conditions = parseFilterObject(filter, fields);

  if (conditions.length === 0) {
    return createEmptyFilterState();
  }

  // If we got a single OR group at root level, wrap it in an AND root
  // so it displays as a nested group in the UI
  if (conditions.length === 1 && conditions[0].type === "group") {
    const group = conditions[0] as FilterGroup;
    if (group.logicalOperator === "$or") {
      return {
        root: createFilterGroup("$and", [group]),
      };
    }
    // If it's an AND group, use it as root directly
    return { root: group };
  }

  // Wrap conditions in root AND group
  return {
    root: createFilterGroup("$and", conditions),
  };
}
