# FastSchema CRUD Operations Documentation

This document provides comprehensive information about CRUD (Create, Read, Update, Delete) operations in the FastSchema JavaScript SDK, based on the backend implementation.

## Table of Contents

- [Overview](#overview)
- [Type System](#type-system)
- [Filter System](#filter-system)
- [List Operations](#list-operations)
- [Create Operations](#create-operations)
- [Update Operations](#update-operations)
- [Delete Operations](#delete-operations)
- [Bulk Operations](#bulk-operations)
- [Backend Implementation Reference](#backend-implementation-reference)

---

## Overview

The FastSchema SDK provides TypeScript types for all CRUD operations that accurately reflect the backend Go implementation. All types are located in `src/types/crud.ts`.

### Key Backend Files Referenced

- **`fastschema/services/content/list.go`** - List/query operations
- **`fastschema/services/content/create.go`** - Create operations
- **`fastschema/services/content/update.go`** - Update operations
- **`fastschema/services/content/delete.go`** - Delete operations
- **`fastschema/db/predicate.go`** - Filter predicates and operators
- **`fastschema/db/operator.go`** - Filter operator types
- **`fastschema/pkg/entdbadapter/query.go`** - Query implementation
- **`fastschema/pkg/entdbadapter/create.go`** - Create implementation
- **`fastschema/pkg/entdbadapter/update.go`** - Update implementation

---

## Type System

### Filter Operators

All filter operators correspond to `fastschema/db/operator.go`:

```typescript
export type FilterOperator =
  | '$eq'                // Equal
  | '$neq'               // Not equal
  | '$gt'                // Greater than
  | '$gte'               // Greater than or equal
  | '$lt'                // Less than
  | '$lte'               // Less than or equal
  | '$like'              // String matching with wildcards (%, _)
  | '$notlike'           // String not matching with wildcards
  | '$contains'          // String contains (case-sensitive)
  | '$notcontains'       // String does not contain (case-sensitive)
  | '$containsfold'      // String contains (case-insensitive)
  | '$notcontainsfold'   // String does not contain (case-insensitive)
  | '$in'                // Value in array (REQUIRES array)
  | '$nin'               // Value not in array (REQUIRES array)
  | '$null';             // Check for null values (boolean)
```

### Logical Operators

```typescript
export type LogicalOperator = '$and' | '$or';
```

### Value Types

```typescript
// Primitive values (for most operators)
export type PrimitiveFilterValue = string | number | boolean | null;

// Array values (for $in and $nin only)
export type ArrayFilterValue = string[] | number[] | boolean[] | null[];
```

### Relation Reference

```typescript
export type RelationRef = {
  id: number;  // Must be number (not string)
};
```

---

## Filter System

### Filter Object Structure

The filter system is type-safe and enforces correct value types for each operator:

```typescript
export type FilterObject = {
  $eq?: PrimitiveFilterValue;
  $neq?: PrimitiveFilterValue;
  $gt?: number | string;
  $gte?: number | string;
  $lt?: number | string;
  $lte?: number | string;
  $like?: string;                    // Only strings
  $notlike?: string;
  $contains?: string;
  $notcontains?: string;
  $containsfold?: string;
  $notcontainsfold?: string;
  $in?: ArrayFilterValue;            // MUST be array
  $nin?: ArrayFilterValue;           // MUST be array
  $null?: boolean;                   // Only boolean
};
```

### Filter Composition

```typescript
// Maps field names to filter values or nested filters
export type FilterFieldsObject = Record<
  string,
  FilterObject | PrimitiveFilterValue | Filter[]
>;

// Logical operators for combining filters
export interface FilterAndOr {
  $or?: Filter[];
  $and?: Filter[];
}

// Combined filter type
export type FilterMixedFieldsAndOr = FilterFieldsObject & FilterAndOr;

// Main filter type
export type Filter = FilterMixedFieldsAndOr | FilterFieldsObject;
```

### Filter Examples

#### Simple Field Filter

```typescript
// Direct value (equivalent to $eq)
const filter: Filter = {
  name: "John"
};

// With operator
const filter: Filter = {
  age: { $gt: 18 }
};
```

#### Multiple Operators on Same Field

```typescript
// Multiple operators are combined with AND
const filter: Filter = {
  age: {
    $gt: 18,   // age > 18 AND
    $lt: 65    // age < 65
  }
};
```

#### Logical Operators

```typescript
// OR condition
const filter: Filter = {
  $or: [
    { status: "active" },
    { priority: { $gt: 5 } }
  ]
};

// Complex nested conditions
const filter: Filter = {
  approved: true,
  status: "online",
  $or: [
    { age: 1 },
    { bio: { $like: "test%", $neq: "test2" } },
    {
      $and: [
        { bio: { $neq: "test", $like: "%a" } },
        { age: { $gt: 1 } }
      ]
    }
  ]
};
```

#### Relation Filters (Dot Notation)

```typescript
// Filter by relation field
const filter: Filter = {
  "owner.name": { $like: "John%" }
};

// Deep nested relation filter
const filter: Filter = {
  "owner.groups.name": { $like: "admin%" }
};
```

#### Array Operators ($in, $nin)

```typescript
// Type-safe: MUST use arrays
const filter: Filter = {
  status: { $in: ["active", "pending"] },  // ✓
  priority: { $nin: [1, 2, 3] }             // ✓
};

// TypeScript error - primitives not allowed
const filter: Filter = {
  status: { $in: "active" }  // ✗ Error!
};
```

---

## List Operations

### API Endpoint

- **Method:** `GET`
- **URL:** `/api/content/{schema}`

### List Options

```typescript
export interface ListOptions {
  filter?: Filter;    // Filter object
  page?: number;      // Page number (default: 1)
  limit?: number;     // Records per page (default: 10)
  sort?: string;      // Sort order (e.g., "-id", "name")
  select?: string;    // Comma-separated fields (e.g., "id,name,category.name")
}
```

### Pagination Response

```typescript
export interface PaginationMeta {
  total: number;         // Total records matching query
  per_page: number;      // Records per page
  current_page: number;  // Current page number
  last_page: number;     // Last page number
}

export interface Pagination<T = Record<string, unknown>> extends PaginationMeta {
  items: T[];           // Array of records
}
```

### Examples

```typescript
// Basic list
const options: ListOptions = {
  page: 1,
  limit: 10
};

// With filtering
const options: ListOptions = {
  filter: {
    status: "active",
    age: { $gt: 18 }
  },
  page: 1,
  limit: 20
};

// With sorting
const options: ListOptions = {
  sort: "-created_at",  // Descending
  limit: 10
};

// With field selection
const options: ListOptions = {
  select: "id,name,category.name,tags.id,tags.name",
  limit: 10
};

// Complete example
const options: ListOptions = {
  filter: {
    status: "active",
    $or: [
      { priority: { $gt: 5 } },
      { featured: true }
    ]
  },
  sort: "-priority,name",
  select: "id,name,priority,category.name",
  page: 1,
  limit: 20
};
```

### Soft Delete Support

```typescript
export interface QueryOptions {
  withTrashed?: boolean;   // Include soft-deleted records
  onlyTrashed?: boolean;   // Only return soft-deleted records
}
```

---

## Create Operations

### API Endpoint

- **Method:** `POST`
- **URL:** `/api/content/{schema}`

### Create Payload

```typescript
export type CreatePayload<T = Record<string, unknown>> = T;
```

### Field Value Types

- **Simple fields:** Direct values (string, number, boolean)
- **Relation fields (O2O, M2O):** Object with id: `{ id: 2 }`
- **Relation fields (O2M, M2M):** Array of objects with id: `[{ id: 2 }, { id: 3 }]`

### Examples

```typescript
// Simple fields only
const payload: CreatePayload = {
  name: "Example Post",
  priority: 1,
  status: "draft"
};

// With O2O or M2O relation
const payload: CreatePayload = {
  name: "Example Post",
  priority: 1,
  category: { id: 2 }
};

// With O2M or M2M relations
const payload: CreatePayload = {
  name: "Example Post",
  priority: 1,
  category: { id: 2 },
  tags: [
    { id: 2 },
    { id: 3 },
    { id: 5 }
  ]
};
```

### Response

```typescript
export type RecordResponse<T = Record<string, unknown>> = T & {
  id: number | string;
  created_at?: string;
  updated_at?: string;
};
```

---

## Update Operations

### API Endpoint

- **Method:** `PUT`
- **URL:** `/api/content/{schema}/{id}`

### Update Operations

The update system supports both direct field updates and operation-based updates based on `fastschema/pkg/entdbadapter/update.go`:

```typescript
export interface UpdateOperations {
  $set?: Record<string, unknown>;              // Set/replace values
  $clear?: Record<string, boolean | RelationRef[]>;  // Clear values
  $add?: Record<string, number | RelationRef[]>;     // Add/increment values
  $expr?: Record<string, string>;              // SQL expressions
}

export type UpdatePayload<T = Record<string, unknown>> =
  Partial<T> & UpdateOperations;
```

### Operation Details

#### `$set` - Set/Replace Values

- **Simple fields:** Replace value
- **Relation fields:** Clear existing and set new relations

```typescript
const payload: UpdatePayload = {
  $set: {
    priority: 2,
    category: { id: 3 },
    tags: [{ id: 2 }, { id: 3 }]  // Replaces all tags
  }
};
```

#### `$clear` - Clear Values

- **Simple fields:** Use `true` to clear/null the field
- **Relation fields:**
  - Use `true` to clear all relations
  - Use array to clear specific relations

```typescript
const payload: UpdatePayload = {
  $clear: {
    description: true,           // Clear description field
    tags: true,                   // Clear all tags
    // OR
    tags: [{ id: 1 }, { id: 2 }] // Remove specific tags
  }
};
```

#### `$add` - Add/Increment Values

- **Numeric fields:** Increment by value
- **Relation fields:** Add relations without removing existing ones

```typescript
const payload: UpdatePayload = {
  $add: {
    priority: 1,                  // Increment priority by 1
    views: 10,                    // Increment views by 10
    tags: [{ id: 4 }, { id: 5 }]  // Add tags without removing existing
  }
};
```

#### `$expr` - SQL Expressions

- Direct SQL expressions for complex updates
- Use with caution

```typescript
const payload: UpdatePayload = {
  $expr: {
    priority: "priority + 1",
    score: "score * 1.1"
  }
};
```

### Update Examples

```typescript
// Direct field updates
const payload: UpdatePayload = {
  name: "Updated Post",
  priority: 2
};

// Mixed direct and operations
const payload: UpdatePayload = {
  name: "Updated Post",          // Direct update
  $set: {
    category: { id: 3 }
  },
  $add: {
    tags: [{ id: 4 }]
  }
};

// Complex update with multiple operations
const payload: UpdatePayload = {
  $set: {
    status: "published",
    priority: 5
  },
  $clear: {
    draft_content: true
  },
  $add: {
    views: 1,
    tags: [{ id: 10 }]
  }
};

// Using expressions
const payload: UpdatePayload = {
  name: "Updated Post",
  $expr: {
    priority: "CASE WHEN priority < 5 THEN priority + 1 ELSE priority END"
  }
};
```

---

## Delete Operations

### API Endpoint

- **Method:** `DELETE`
- **URL:** `/api/content/{schema}/{id}`

### Delete Response

```typescript
export interface DeleteResponse {
  id: number | string;
}
```

### Example

```typescript
// Delete returns the deleted record's ID
const response: DeleteResponse = {
  id: 1
};
```

---

## Bulk Operations

### Bulk Update

Update multiple records matching a filter.

#### API Endpoint

- **Method:** `PUT`
- **URL:** `/api/content/{schema}/bulk`

#### Parameters

```typescript
export interface BulkUpdateParams<T = Record<string, unknown>> {
  filter: Filter;              // Filter to identify records
  payload: UpdatePayload<T>;   // Update operations
}
```

#### Example

```typescript
const params: BulkUpdateParams = {
  filter: {
    status: "draft",
    created_at: { $lt: "2024-01-01" }
  },
  payload: {
    $set: {
      status: "archived"
    }
  }
};
```

### Bulk Delete

Delete multiple records matching a filter.

#### API Endpoint

- **Method:** `DELETE`
- **URL:** `/api/content/{schema}/bulk`

#### Parameters

```typescript
export interface BulkDeleteParams {
  filter: Filter;  // Filter to identify records
}
```

#### Example

```typescript
const params: BulkDeleteParams = {
  filter: {
    status: "spam",
    created_at: { $lt: "2023-01-01" }
  }
};
```

---

## Backend Implementation Reference

### Query Implementation (`fastschema/pkg/entdbadapter/query.go`)

Key features:
- **Select:** Field selection with nested relation support (dot notation)
- **Limit/Offset:** Pagination
- **Order:** Sorting (prefix with `-` for descending)
- **Where:** Filter predicates
- **Edge Loading:** Automatic loading of relation fields (O2O, O2M, M2M)
- **Soft Deletes:** `WithTrashed()` and `OnlyTrashed()` methods

### Create Implementation (`fastschema/pkg/entdbadapter/create.go`)

Key features:
- **Field Specs:** Non-relation fields
- **Edge Specs:** Relation fields (uses `GetRelationEntityIDs`)
- **Auto-commit:** Transaction support

### Update Implementation (`fastschema/pkg/entdbadapter/update.go`)

Key methods:
- **`ProcessUpdateBlockSet`**: Handles `$set` operations
- **`ProcessUpdateBlockClear`**: Handles `$clear` operations
- **`ProcessUpdateBlockAdd`**: Handles `$add` operations
- **`ProcessFieldExpr`**: Handles `$expr` SQL expressions

Important notes:
- Relation `$set` is implemented as `$clear` + `$add`
- Non-owner relations trigger timestamp updates
- Supports both simple fields and relation fields

### Predicate System (`fastschema/db/predicate.go`)

Key features:
- **`CreatePredicatesFromFilterObject`**: Converts filter objects to predicates
- **Nested conditions**: Supports `$and` and `$or`
- **Relation filters**: Supports dot notation (e.g., `owner.groups.name`)
- **Field validation**: Validates values against field types

### Filter Object Structure

Backend processing:
1. Each field in filter object is connected by AND
2. `$or` and `$and` create nested predicate groups
3. Dot notation creates relation joins
4. Multiple operators on same field are combined with AND

---

## API Response Format

All API responses follow this format:

```typescript
export interface ApiResponse<T = unknown> {
  data: T;
  error?: {
    message: string;
    code?: string;
  };
}
```

### Success Response

```typescript
{
  "data": {
    "id": 1,
    "name": "Example",
    // ... other fields
  }
}
```

### List Response

```typescript
{
  "data": {
    "total": 100,
    "per_page": 10,
    "current_page": 1,
    "last_page": 10,
    "items": [
      { "id": 1, "name": "Item 1" },
      { "id": 2, "name": "Item 2" }
    ]
  }
}
```

### Error Response

```typescript
{
  "error": {
    "message": "Record not found",
    "code": "NOT_FOUND"
  }
}
```

---

## Type Safety Best Practices

1. **Use specific types for operations:**
   ```typescript
   const filter: Filter = { ... };
   const payload: CreatePayload<Post> = { ... };
   ```

2. **Leverage TypeScript inference:**
   ```typescript
   // TypeScript will error if $in doesn't receive an array
   const filter: Filter = {
     status: { $in: ["active", "pending"] }  // ✓
   };
   ```

3. **Use generic types for typed responses:**
   ```typescript
   interface Post {
     id: number;
     title: string;
     content: string;
   }

   const response: Pagination<Post> = await api.list(...);
   ```

4. **Relation references must use numeric IDs:**
   ```typescript
   const payload: CreatePayload = {
     category: { id: 2 }  // ✓ number
     // NOT: { id: "2" }  // ✗ string not allowed
   };
   ```

---

## Known Limitations

1. **Many-to-Many with `$neq`**: Filtering on M2M relations with `$neq` may not work correctly (backend limitation)

2. **Relation ID Type**: Backend expects numeric IDs, string IDs are not supported

3. **Soft Delete Config**: Soft delete features only work if enabled in backend configuration

---

## Migration from Legacy Types

If migrating from `query-mutation.ts`:

### Changes:
- ✅ `FilterObject` replaces old `FieldFilter`
- ✅ `Pagination` replaces `PaginatedResponse`
- ✅ `ListOptions` replaces `ListParams`
- ✅ Added `PaginationMeta` for metadata separation
- ✅ Type-safe operators (e.g., `$in` requires arrays)
- ✅ Removed confusing `RelationContentArrayUpdate` types

### Not Migrated:
- ❌ `RelationContentArrayUpdate` - Use `UpdateOperations` instead
- ❌ `RelationContentArrayCreate` - Use `RelationRef[]` instead
- ❌ `RelationContentUpdate` - Use `UpdatePayload` instead
- ❌ `Entity` dependency - Types are now decoupled

---

## Additional Resources

- **Backend Documentation:** https://fastschema.com/docs/backend/
- **Backend Source Code:** `fastschema/` directory
- **Type Definitions:** `client/packages/sdk/src/types/crud.ts`

---

**Last Updated:** 2025-10-23
**Backend Version:** Based on fastschema Go implementation
**SDK Version:** Compatible with FastSchema v0.x
