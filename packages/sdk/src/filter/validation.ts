import { isFilterCondition, isFilterGroup } from "./utils";

import type {
  FieldOption,
  FilterCondition,
  FilterGroup,
  FilterState,
} from "./types";

export interface ValidationError {
  id: string;
  message: string;
}

/**
 * Validate a single filter condition
 */
const validateCondition = (
  condition: FilterCondition,
  fields: FieldOption[],
): ValidationError | null => {
  const { id, fieldPath, operator, value, enabled } = condition;

  // Skip disabled conditions
  if (!enabled) {
    return null;
  }

  // Field is required
  if (!fieldPath) {
    return { id, message: "Please select a field" };
  }

  // Operator is required
  if (!operator) {
    return { id, message: "Please select an operator" };
  }

  // Validate field exists
  const field = fields.find((f) => f.value === fieldPath);
  if (!field) {
    return { id, message: "Invalid field selected" };
  }

  // $null operator doesn't need a value validation (it's a boolean)
  if (operator === "$null") {
    return null;
  }

  // $between needs two values
  if (operator === "$between") {
    if (!Array.isArray(value) || value.length !== 2) {
      return { id, message: "Between requires two values" };
    }
    if (value[0] === undefined || value[0] === null || value[0] === "") {
      return { id, message: "Please enter the start value" };
    }
    if (value[1] === undefined || value[1] === null || value[1] === "") {
      return { id, message: "Please enter the end value" };
    }
    // Validate range order for numbers
    if (
      typeof value[0] === "number" &&
      typeof value[1] === "number" &&
      value[0] > value[1]
    ) {
      return { id, message: "Start value must be less than end value" };
    }
    return null;
  }

  // Array operators need non-empty array
  if (operator === "$in" || operator === "$nin") {
    if (!Array.isArray(value) || value.length === 0) {
      return { id, message: "Please enter at least one value" };
    }
    return null;
  }

  // Other operators need a value
  if (value === undefined || value === null || value === "") {
    return { id, message: "Please enter a value" };
  }

  // Type-specific validation
  const fieldType = field.type;
  const integerTypes = [
    "int",
    "int8",
    "int16",
    "int32",
    "int64",
    "uint",
    "uint8",
    "uint16",
    "uint32",
    "uint64",
  ];
  const floatTypes = ["float", "float32", "float64"];
  const dateTypes = ["datetime", "time"];

  if (integerTypes.includes(fieldType)) {
    if (typeof value === "string" && !/^-?\d+$/.test(value)) {
      return { id, message: "Please enter a valid integer" };
    }
  } else if (floatTypes.includes(fieldType)) {
    if (typeof value === "string" && Number.isNaN(Number.parseFloat(value))) {
      return { id, message: "Please enter a valid number" };
    }
  } else if (
    dateTypes.includes(fieldType) &&
    typeof value === "string" &&
    value !== ""
  ) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return { id, message: "Please enter a valid date" };
    }
  }

  return null;
};

/**
 * Validate a filter group recursively
 */
export const validateGroup = (
  group: FilterGroup,
  fields: FieldOption[],
): ValidationError[] => {
  const errors: ValidationError[] = [];

  for (const item of group.conditions) {
    if (isFilterCondition(item)) {
      const error = validateCondition(item, fields);
      if (error) {
        errors.push(error);
      }
    } else if (isFilterGroup(item)) {
      errors.push(...validateGroup(item, fields));
    }
  }

  return errors;
};

/**
 * Validate entire filter state
 */
export const validateFilterState = (
  state: FilterState,
  fields: FieldOption[],
): ValidationError[] => {
  return validateGroup(state.root, fields);
};

/**
 * Check if filter state has any validation errors
 */
export const isFilterStateValid = (
  state: FilterState,
  fields: FieldOption[],
): boolean => {
  return validateFilterState(state, fields).length === 0;
};
