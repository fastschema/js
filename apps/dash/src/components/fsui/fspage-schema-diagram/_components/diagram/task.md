# Schema Diagram Refactoring Task

## Overview

Refactor the legacy schema diagram component to use the new type system and modern patterns.

### Source (Legacy)

`apps/dash/src/registry/fsui/fspage-schema-diagram/_legacy-diagram/`

### Target (New)

`apps/dash/src/registry/fsui/fspage-schema-diagram/_components/diagram/`

---

## Key Changes Required

### 1. Type System Migration

| Legacy Type               | New Type                                   |
| ------------------------- | ------------------------------------------ |
| `Schema` (legacy)         | `SchemaDefinition` from SDK                |
| `SchemaField` (legacy)    | `FieldDefinition` from SDK                 |
| `SchemaRelation` (legacy) | `FieldRelation` from SDK                   |
| `SchemaFile` (legacy)     | Remove - use `SchemaDefinition[]` directly |

### 2. Field Types to Support

**Legacy:** string, text, number, boolean, datetime, date, json, relation

**New (SDK):**

- Primary: uuid, string, int*, uint*, float\*
- Extended: bool, time, json, bytes, enum, text, relation, file

### 3. Relation Types

**Legacy:** o2o, o2m, m2o, m2m

**New (SDK):** o2o, o2m, m2m (no m2o - handled via inverse relations)

Additional relation properties to support:

- source_column, target_column
- junction_table (for m2m)
- on_delete, on_update
- optional

---

## Tasks

### Phase 1: Core Setup

- [x] Create task.md with refactoring plan
- [x] Create directory structure
- [x] Create types.ts - Type definitions and adapters
- [x] Create constants.ts - Shared constants (colors, dimensions)

### Phase 2: Layout & Utilities

- [x] Create layout-utils.ts - Dagre layout utilities (adapted)
- [x] Create hooks/use-diagram.ts - Core diagram state management
- [x] Create hooks/use-hover-highlight.ts - Hover highlighting logic

### Phase 3: Components

- [x] Create schema-node.tsx - Schema node component
- [x] Create diagram-panel.tsx - Main ReactFlow diagram panel
- [x] Create index.tsx - Main export

### Phase 4: Integration

- [x] Styles are inherited from legacy CSS (already included in project)
- [x] TypeScript compilation passes with no errors
- [x] Updated page.tsx to use new component with real data from appConfig
- [ ] Remove legacy component references when ready

---

## Architecture Decisions

### 1. Simplified API

The new component will accept `SchemaDefinition[]` directly instead of wrapping in `SchemaFile[]`.

### 2. Callbacks

```typescript
interface DiagramCallbacks {
  onFieldClick?: (schema: string, field: string) => void;
  onSchemaClick?: (schema: string) => void;
  onSchemaAdd?: () => void;
  onLayoutChange?: (
    positions: Record<string, { x: number; y: number }>,
  ) => void;
}
```

### 3. Read-Only Mode

Support read-only mode where editing callbacks are disabled.

### 4. Field Type Colors

Map all new field types to colors:

- String types: emerald
- Number types: blue
- Boolean: amber
- DateTime/Time: purple
- JSON/Bytes: orange
- Enum: indigo
- File: pink
- Relation: cyan

---

## File Structure

```
diagram/
├── index.tsx           # Main export
├── types.ts            # Type definitions
├── constants.ts        # Shared constants
├── layout-utils.ts     # Dagre layout utilities
├── diagram-panel.tsx   # Main ReactFlow panel
├── schema-node.tsx     # Schema node component
├── hooks/
│   ├── use-diagram.ts          # Core state management
│   └── use-hover-highlight.ts  # Hover highlighting
├── styles/
│   └── index.css       # Custom styles
└── task.md             # This file
```

---

## Progress Log

### 2026-01-09

- Created task.md with initial plan
- Analyzed legacy component structure (13 files, ~3000 LOC)
- Identified key type differences between legacy and SDK types
- **Completed Phase 1**: Created types.ts and constants.ts
- **Completed Phase 2**: Created layout-utils.ts and hooks (use-diagram.ts, use-hover-highlight.ts)
- **Completed Phase 3**: Created schema-node.tsx, diagram-panel.tsx, and index.tsx

## Implementation Notes

### Key Differences from Legacy

1. **Type System**: Uses `SchemaDefinition` and `FieldDefinition` from `@fsco/sdk/types/schema` instead of custom legacy types

2. **Simplified Props**: Accepts `SchemaDefinition[]` directly instead of `SchemaFile[]`

3. **Extended Field Types**: Supports all SDK field types including:
   - uuid, string, text, bytes
   - int, int8, int16, int32, int64
   - uint, uint8, uint16, uint32, uint64
   - float32, float64
   - bool, time, json, enum, file, relation

4. **Modular Architecture**: Split into separate files:
   - `types.ts` - Type definitions
   - `constants.ts` - Colors, dimensions, utilities
   - `layout-utils.ts` - Dagre layout logic
   - `hooks/use-diagram.ts` - State management
   - `hooks/use-hover-highlight.ts` - Hover effects
   - `schema-node.tsx` - Node component
   - `diagram-panel.tsx` - Main panel

5. **Read-Only Mode**: Added `readOnly` prop to disable editing callbacks

6. **Callbacks**: Simplified callback interface:
   - `onSchemaEdit` - Edit schema
   - `onFieldAdd` - Add field
   - `onFieldEdit` - Edit field
   - `onFieldDelete` - Delete field

### Usage Example

```tsx
import { DiagramPanel } from "./_components/diagram";
import type { SchemaDefinition } from "@fsco/sdk/types/schema";

const schemas: SchemaDefinition[] = [...];

<DiagramPanel
  schemas={schemas}
  onSchemaEdit={(schema) => console.log("Edit schema", schema)}
  onFieldAdd={(schemaName) => console.log("Add field to", schemaName)}
  onFieldEdit={(schemaName, field) => console.log("Edit field", field)}
  onFieldDelete={(schemaName, fieldName) => console.log("Delete field", fieldName)}
/>
```

### Files Created

| File                           | Lines     | Description                           |
| ------------------------------ | --------- | ------------------------------------- |
| `types.ts`                     | ~75       | Type definitions and interfaces       |
| `constants.ts`                 | ~100      | Colors, dimensions, utility functions |
| `layout-utils.ts`              | ~195      | Dagre layout calculation              |
| `hooks/use-diagram.ts`         | ~180      | Core diagram state management         |
| `hooks/use-hover-highlight.ts` | ~60       | Hover highlighting logic              |
| `schema-node.tsx`              | ~215      | Schema node React component           |
| `diagram-panel.tsx`            | ~195      | Main ReactFlow diagram panel          |
| `index.tsx`                    | ~45       | Exports                               |
| **Total**                      | **~1065** | Reduced from legacy ~3000 LOC         |
