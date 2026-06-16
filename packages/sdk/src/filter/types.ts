import type {
  FieldDefinition,
  FieldType,
  FilterOperator,
  LogicalOperator,
} from "../types";

/** Extended filter operators including UI-specific ones */
export type ExtendedFilterOperator = FilterOperator | "$between";

/** UI-friendly operator definition */
export interface OperatorOption {
  value: ExtendedFilterOperator;
  label: string;
  shortLabel: string;
  requiresValue: boolean;
  isArrayOperator: boolean;
  valueCount: 1 | 2 | "many"; // 1 = single, 2 = between, many = array
}

/** Filter value types */
export type FilterValue =
  | string
  | number
  | boolean
  | null
  | string[]
  | number[]
  | (string | number)[]
  | Date
  | [Date | undefined, Date | undefined] // For between dates
  | [number | undefined, number | undefined] // For between numbers
  | undefined;

/** Represents a single filter condition */
export interface FilterCondition {
  id: string;
  type: "condition";
  fieldPath: string; // e.g., "name" or "categories.name"
  operator: ExtendedFilterOperator;
  value: FilterValue;
  enabled: boolean;
}

/** Represents a group of conditions with logical operator */
export interface FilterGroup {
  id: string;
  type: "group";
  logicalOperator: LogicalOperator;
  conditions: (FilterCondition | FilterGroup)[];
}

/** Root filter state */
export interface FilterState {
  root: FilterGroup;
}

/** Field option for dropdown */
export interface FieldOption {
  value: string; // Field path
  label: string; // Display label
  type: FieldType; // Field type for operator selection
  fieldDef: Partial<FieldDefinition> & { name: string; type: string }; // Allow partial for custom fields
  relationSchema?: string;
  isRelationField: boolean;
  isCustomField?: boolean; // True if user entered a custom field path
  depth: number; // 0 for direct fields, 1+ for relation fields
}

/** Field type categories for operator mapping */
export type FieldTypeCategory =
  | "text"
  | "number"
  | "boolean"
  | "datetime"
  | "enum"
  | "relation"
  | "json"
  | "custom"
  | "unknown";

/** Validation result */
export interface FilterValidationResult {
  valid: boolean;
  errors: string[];
}
