import type { FieldDefinition } from "fastschema";

// Node dimensions
export const NODE_WIDTH = 240;
export const NODE_HEIGHT_BASE = 60;
export const FIELD_HEIGHT = 28;

// Dagre layout options
export const DAGRE_OPTIONS = {
  rankdir: "TB" as const,
  ranksep: 40,
  nodesep: 25,
  edgesep: 10,
};

// Connected-component layout options
export const COMPONENT_GAP = 40; // Gap between separate connected components
export const ORPHAN_COLUMNS = 6; // Max columns in orphan schema grid

// Relation type labels
export const RELATION_LABELS: Record<string, string> = {
  o2o: "1:1",
  o2m: "1:n",
  m2m: "n:n",
};

// Relation colors (CSS variable names)
export const RELATION_COLORS: Record<string, string> = {
  o2o: "hsl(var(--relation-o2o))",
  o2m: "hsl(var(--relation-o2m))",
  m2m: "hsl(var(--relation-m2m))",
  default: "hsl(var(--relation-line))",
};

// Field type color classes
export const FIELD_TYPE_COLORS: Record<string, string> = {
  // String types
  string: "text-emerald-600",
  text: "text-emerald-600",
  uuid: "text-emerald-600",
  bytes: "text-emerald-600",

  // Number types
  int: "text-blue-600",
  int8: "text-blue-600",
  int16: "text-blue-600",
  int32: "text-blue-600",
  int64: "text-blue-600",
  uint: "text-blue-600",
  uint8: "text-blue-600",
  uint16: "text-blue-600",
  uint32: "text-blue-600",
  uint64: "text-blue-600",
  float32: "text-blue-600",
  float64: "text-blue-600",

  // Boolean
  bool: "text-amber-600",

  // Date/Time
  time: "text-purple-600",

  // JSON
  json: "text-orange-600",

  // Enum
  enum: "text-indigo-600",

  // File
  file: "text-pink-600",

  // Relation
  relation: "text-info",

  // Default
  default: "text-muted-foreground",
};

/**
 * Get the color class for a field type
 */
export function getFieldTypeColor(type: FieldDefinition["type"]): string {
  return FIELD_TYPE_COLORS[type] || FIELD_TYPE_COLORS.default;
}

/**
 * Get the display label for a relation type
 */
export function getRelationLabel(type: string): string {
  return RELATION_LABELS[type] || type;
}

/**
 * Get the color for a relation type
 */
export function getRelationColor(type: string): string {
  return RELATION_COLORS[type] || RELATION_COLORS.default;
}

/**
 * Calculate node height based on number of fields
 */
export function getNodeHeight(fieldsCount: number): number {
  return NODE_HEIGHT_BASE + fieldsCount * FIELD_HEIGHT;
}

/**
 * Get a display-friendly type name
 */
export function getDisplayTypeName(type: FieldDefinition["type"]): string {
  // Simplify integer types for display
  if (type.startsWith("int") || type.startsWith("uint")) {
    return type === "int" || type === "uint" ? type : type;
  }
  if (type.startsWith("float")) {
    return "float";
  }
  return type;
}
