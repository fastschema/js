import type { FieldDefinition, FieldRelation } from "fastschema";

// The layout needs the size of a node before it is drawn. The classes in
// schema-node.tsx have the same values.
export const NODE_WIDTH = 260;
export const NODE_HEIGHT_BASE = 46;
export const FIELD_HEIGHT = 28;

export const DAGRE_OPTIONS = {
  ranksep: 110,
  nodesep: 40,
  edgesep: 20,
};

// Gap between groups of schemas, wider than the loop of a self relation
export const COMPONENT_GAP = 100;

const TYPE_COLORS = {
  text: "text-emerald-700 dark:text-emerald-400",
  number: "text-blue-700 dark:text-blue-400",
  bool: "text-amber-700 dark:text-amber-400",
  time: "text-purple-700 dark:text-purple-400",
  json: "text-orange-700 dark:text-orange-400",
  enum: "text-indigo-700 dark:text-indigo-400",
  relation: "text-sky-700 dark:text-sky-400",
  other: "text-muted-foreground",
};

export function getFieldTypeColor(type: FieldDefinition["type"]): string {
  if (/^(u?int|float)/.test(type)) return TYPE_COLORS.number;
  if (["string", "text", "uuid", "bytes"].includes(type)) {
    return TYPE_COLORS.text;
  }
  if (type === "file") return TYPE_COLORS.relation;
  return TYPE_COLORS[type as keyof typeof TYPE_COLORS] ?? TYPE_COLORS.other;
}

/** How many records are on both ends, read from the schema with the field. */
export function getCardinality({
  type,
  owner,
}: Pick<FieldRelation, "type" | "owner">): string {
  if (type === "o2o") return "1:1";
  if (type === "m2m") return "n:n";
  return owner ? "1:n" : "n:1";
}

export function getNodeHeight(fieldsCount: number): number {
  return NODE_HEIGHT_BASE + fieldsCount * FIELD_HEIGHT;
}
