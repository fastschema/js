/**
 * Filter operators for querying records
 * Corresponds to fastschema/db/operator.go OperatorType
 */
export type FilterOperator =
  | "$eq" // Equal
  | "$neq" // Not equal
  | "$gt" // Greater than
  | "$gte" // Greater than or equal
  | "$lt" // Less than
  | "$lte" // Less than or equal
  | "$like" // String matching with wildcards (%, _)
  | "$notlike" // String not matching with wildcards
  | "$contains" // String contains (case-sensitive)
  | "$notcontains" // String does not contain (case-sensitive)
  | "$containsfold" // String contains (case-insensitive)
  | "$notcontainsfold" // String does not contain (case-insensitive)
  | "$in" // Value in array
  | "$nin" // Value not in array
  | "$null"; // Check for null values (boolean)

/**
 * Logical operators for combining filter conditions
 */
export type LogicalOperator = "$and" | "$or";

/**
 * Primitive filter value types (non-array)
 */
export type PrimitiveFilterValue = string | number | boolean | null;

/**
 * Array filter value types (for $in and $nin operators)
 */
export type ArrayFilterValue = string[] | number[] | boolean[] | null[];

/**
 * Filter object with operators for a single field
 * Type-safe: $in/$nin require arrays, other operators require primitives
 *
 * Examples:
 * - { "$gt": 1, "$lt": 10 } ✓
 * - { "$in": [1, 2, 3] } ✓
 * - { "$in": 1 } ✗ (error: $in requires array)
 */
export type FilterObject = {
  $eq?: PrimitiveFilterValue;
  $neq?: PrimitiveFilterValue;
  $gt?: number | string;
  $gte?: number | string;
  $lt?: number | string;
  $lte?: number | string;
  $like?: string;
  $notlike?: string;
  $contains?: string;
  $notcontains?: string;
  $containsfold?: string;
  $notcontainsfold?: string;
  $in?: ArrayFilterValue;
  $nin?: ArrayFilterValue;
  $null?: boolean;
};

/**
 * Filter fields object - maps field names to filter values or nested filters
 */
export type FilterFieldsObject = Record<
  string,
  FilterObject | PrimitiveFilterValue | Filter[]
>;

/**
 * Logical operators interface for combining filters
 */
export interface FilterAndOr {
  $or?: Filter[];
  $and?: Filter[];
}

/**
 * Combined filter type with fields and logical operators
 */
export type FilterMixedFieldsAndOr = FilterFieldsObject & FilterAndOr;

/**
 * Filter object for querying records
 * Supports nested conditions with $and/$or and relation filtering with dot notation
 *
 * Examples:
 * - Simple field: { "name": "John" }
 * - With operator: { "age": { "$gt": 18, "$lt": 65 } }
 * - Logical operators: { "$or": [{ "status": "active" }, { "priority": { "$gt": 5 } }] }
 * - Relation filter: { "owner.groups.name": { "$like": "admin%" } }
 */
export type Filter = FilterMixedFieldsAndOr | FilterFieldsObject;

/**
 * Query parameters for listing records
 * Based on fastschema/services/content/list.go
 */
export interface ListOptions {
  /**
   * Filter object for querying records
   * Supports complex nested conditions and relation filtering
   */
  filter?: Filter;

  /** Page number (default: 1) */
  page?: number;

  /** Number of records per page (default: 10) */
  limit?: number;

  /**
   * Sort order, prefix with - for descending, + for ascending
   * Examples: "name", "-created_at", "+priority"
   * Default: "-id"
   */
  sort?: string;

  /**
   * Comma-separated list of fields to select
   * Supports dot notation for nested relation fields
   * Example: "id,name,category.name,tags.id"
   */
  select?: string[];

  /** Additional options for selecting relation fields: limit, offset, select, sort */
  selectOptions?: Record<string, {
    select?: string[];
    filter?: Filter;
    sort?: string;
    limit?: number;
    page?: number;
  }>;

  /** loadRelations option to include related entities */
  loadRelations?: boolean | string[];
}

/**
 * Pagination metadata
 */
export interface PaginationMeta {
  /** Total number of records matching the query */
  total: number;
  /** Number of records per page */
  per_page: number;
  /** Current page number */
  current_page: number;
  /** Last page number */
  last_page: number;
}

/**
 * Pagination response structure
 * Based on fastschema/services/content/list.go Pagination struct
 */
export interface Pagination<T = Record<string, unknown>>
  extends PaginationMeta {
  /** Array of records */
  items: T[];
}

/**
 * Query options for soft delete support
 * Based on fastschema/pkg/entdbadapter/query.go
 */
export interface QueryOptions {
  /** Include soft-deleted records in results */
  withTrashed?: boolean;
  /** Only return soft-deleted records */
  onlyTrashed?: boolean;
}
