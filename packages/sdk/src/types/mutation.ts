import type { Filter } from "./query";

/**
 * Relation reference for creating/updating relation fields
 * Example: { "id": 2 }
 */
export type RelationRef = {
  id: number;
};

/**
 * Update operations for bulk updates
 * Based on fastschema/pkg/entdbadapter/update.go
 */
export interface UpdateOperations {
  /**
   * Set field values (replace)
   * For relation fields, this clears existing relations and sets new ones
   * Example: { "priority": 2, "category": { "id": 3 } }
   */
  $set?: Record<string, unknown>;

  /**
   * Clear field values
   * For simple fields: set to null/empty
   * For relation fields: remove all relations or specific ones
   * Examples:
   * - { "tags": true } - clear all tags
   * - { "tags": [{ "id": 1 }, { "id": 2 }] } - remove specific tags
   */
  $clear?: Record<string, boolean | RelationRef[]>;

  /**
   * Add to field values
   * For numeric fields: increment by value
   * For relation fields: add new relations without removing existing ones
   * Example: { "priority": 1, "tags": [{ "id": 4 }, { "id": 5 }] }
   */
  $add?: Record<string, number | RelationRef[]>;

  /**
   * SQL expression-based updates
   * Allows direct SQL expressions for complex updates
   * Example: { "priority": "priority + 1" }
   */
  $expr?: Record<string, string>;
}

/**
 * Create record payload
 * Based on fastschema/services/content/create.go
 *
 * Field values:
 * - Simple fields: direct values (string, number, boolean)
 * - Relation fields: objects with id or arrays of objects with id
 *
 * Example:
 * {
 *   "name": "Example Post",
 *   "priority": 1,
 *   "category": { "id": 2 },
 *   "tags": [{ "id": 2 }, { "id": 3 }]
 * }
 */
export type CreatePayload<T = Record<string, unknown>> = T;

/**
 * Update record payload
 * Based on fastschema/services/content/update.go
 *
 * Supports both simple field updates and operation-based updates
 * Can mix direct field updates with update operations
 *
 * Example:
 * {
 *   "name": "Updated Post",
 *   "$set": { "priority": 2 },
 *   "$clear": { "tags": true },
 *   "$add": { "tags": [{ "id": 4 }] }
 * }
 */
export type UpdatePayload<T = Record<string, unknown>> = Partial<T> &
  UpdateOperations;

/**
 * Record response type
 * Generic type for created/updated record responses
 */
export type RecordResponse<T = Record<string, unknown>> = T & {
  id: number | string;
  created_at?: string;
  updated_at?: string;
};

/**
 * Delete response
 * Based on fastschema/services/content/delete.go
 */
export interface DeleteResponse {
  id: number | string;
}

/**
 * Bulk delete parameters
 * Uses filter to specify which records to delete
 */
export interface BulkDeleteParams {
  /** Filter object to identify records to delete */
  filter: Filter;
}

/**
 * Bulk update parameters
 * Uses filter to specify which records to update
 */
export interface BulkUpdateParams<T = Record<string, unknown>> {
  /** Filter object to identify records to update */
  filter: Filter;
  /** Update payload with operations */
  payload: UpdatePayload<T>;
}
