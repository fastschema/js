import { MarkerType } from "reactflow";

import { getCardinality, getNodeHeight, NODE_WIDTH } from "./constants";

import type { RelationEdgeData, SchemaNodeData } from "./types";
import type { SchemaDefinition } from "fastschema";
import type { Edge, Node } from "reactflow";

// ============================================================================
// Connected-Component Extraction
// ============================================================================

/**
 * Find connected components in the schema graph using BFS.
 * Schemas connected by relations (directly or transitively) form a component.
 * Schemas with no relations are treated as orphans.
 */
export function findConnectedComponents(schemas: SchemaDefinition[]): {
  components: SchemaDefinition[][];
  orphans: SchemaDefinition[];
} {
  const schemaMap = new Map<string, SchemaDefinition>();
  for (const s of schemas) {
    schemaMap.set(s.name, s);
  }

  // Build adjacency list (only for schemas that exist in the input)
  const adjacency = new Map<string, Set<string>>();
  for (const s of schemas) {
    adjacency.set(s.name, new Set());
  }

  for (const schema of schemas) {
    for (const field of schema.fields) {
      // File fields have a relation too, to the schema "file".
      if (field.relation && schemaMap.has(field.relation.schema)) {
        // Both names were seeded into `adjacency` above, so reads are present.
        adjacency.get(schema.name)?.add(field.relation.schema);
        adjacency.get(field.relation.schema)?.add(schema.name);
      }
    }
  }

  // Separate orphans (no edges) from connected schemas
  const orphans: SchemaDefinition[] = [];
  const connectedSchemaNames = new Set<string>();

  for (const schema of schemas) {
    if ((adjacency.get(schema.name)?.size ?? 0) === 0) {
      orphans.push(schema);
    } else {
      connectedSchemaNames.add(schema.name);
    }
  }

  // BFS to find connected components among connected schemas
  const visited = new Set<string>();
  const components: SchemaDefinition[][] = [];

  for (const name of connectedSchemaNames) {
    if (visited.has(name)) continue;

    const component: SchemaDefinition[] = [];
    const queue = [name];
    visited.add(name);

    while (queue.length > 0) {
      const current = queue.shift();
      if (current === undefined) break;

      const currentSchema = schemaMap.get(current);
      if (currentSchema) component.push(currentSchema);

      for (const neighbor of adjacency.get(current) ?? []) {
        if (!visited.has(neighbor) && connectedSchemaNames.has(neighbor)) {
          visited.add(neighbor);
          queue.push(neighbor);
        }
      }
    }

    components.push(component);
  }

  // Sort components by size (largest first) for better visual arrangement
  components.sort((a, b) => b.length - a.length);

  return { components, orphans };
}

// ============================================================================
// Bounding Box Utilities
// ============================================================================

export interface BoundingBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
}

/**
 * Compute bounding box for a set of nodes (accounting for node dimensions).
 */
export function computeBoundingBox(nodes: Node<SchemaNodeData>[]): BoundingBox {
  if (nodes.length === 0) {
    return { minX: 0, minY: 0, maxX: 0, maxY: 0, width: 0, height: 0 };
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const node of nodes) {
    const h = getNodeHeight(node.data.schema.fields.length);
    minX = Math.min(minX, node.position.x);
    minY = Math.min(minY, node.position.y);
    maxX = Math.max(maxX, node.position.x + NODE_WIDTH);
    maxY = Math.max(maxY, node.position.y + h);
  }

  return {
    minX,
    minY,
    maxX,
    maxY,
    width: maxX - minX,
    height: maxY - minY,
  };
}

/**
 * Translate a set of nodes so the bounding box origin is at (offsetX, offsetY).
 */
export function translateNodes(
  nodes: Node<SchemaNodeData>[],
  offsetX: number,
  offsetY: number,
): void {
  const bb = computeBoundingBox(nodes);
  const dx = offsetX - bb.minX;
  const dy = offsetY - bb.minY;
  for (const node of nodes) {
    node.position.x += dx;
    node.position.y += dy;
  }
}

// ============================================================================
// Edge Creation
// ============================================================================

type Position = { x: number; y: number };

/** Lines run between the sides that face each other. */
const getHandles = (
  {
    sourceField,
    targetField,
  }: Pick<RelationEdgeData, "sourceField" | "targetField">,
  source: Position,
  target: Position,
  isSelf: boolean,
) => {
  const sourceIsLeft = source.x < target.x;
  return {
    sourceHandle: `${sourceField}-${isSelf || sourceIsLeft ? "right" : "left"}`,
    targetHandle: `${targetField}-${isSelf || !sourceIsLeft ? "right" : "left"}`,
  };
};

const ARROW = {
  type: MarkerType.ArrowClosed,
  color: "var(--relation-line)",
  width: 14,
  height: 14,
};

/** One edge for each relation, although both schemas describe it. */
export function buildEdges(
  schemas: SchemaDefinition[],
  nodes: Node<SchemaNodeData>[],
): Edge<RelationEdgeData>[] {
  const edges: Edge<RelationEdgeData>[] = [];
  const positions = new Map(nodes.map((n) => [n.id, n.position]));
  const known = new Set<string>();

  for (const schema of schemas) {
    for (const { name, relation } of schema.fields) {
      if (!relation) continue;
      const source = positions.get(schema.name);
      const target = positions.get(relation.schema);
      if (!source || !target) continue;

      const targetField = relation.field ?? "";
      const here = `${schema.name}.${name}`;
      const there = `${relation.schema}.${targetField}`;
      if (known.has(`${there}-${here}`)) continue;
      known.add(`${here}-${there}`);

      const isSelf = schema.name === relation.schema;
      const data = {
        sourceField: name,
        targetField,
        relationType: relation.type,
      };
      const cardinality = getCardinality(relation);
      edges.push({
        id: `${here}-${there}`,
        source: schema.name,
        target: relation.schema,
        ...getHandles(data, source, target, isSelf),
        type: isSelf ? "selfRelation" : "default",
        label: cardinality,
        labelStyle: { fontSize: 11, fill: "var(--muted-foreground)" },
        labelBgStyle: { fill: "var(--background)" },
        labelBgPadding: [4, 2],
        labelBgBorderRadius: 4,
        style: { stroke: "var(--relation-line)", strokeWidth: 1.5 },
        // The arrows point to the side with many records.
        markerStart: cardinality.startsWith("n") ? ARROW : undefined,
        markerEnd: cardinality.endsWith("n") ? ARROW : undefined,
        data,
      });
    }
  }

  return edges;
}

/** Moves the lines to the other side of a schema after it was dragged. */
export function updateEdgesForMovedNode(
  nodes: Node[],
  edges: Edge<RelationEdgeData>[],
): Edge<RelationEdgeData>[] {
  const positions = new Map(nodes.map((n) => [n.id, n.position]));
  let hasChanged = false;

  const updated = edges.map((edge) => {
    const source = positions.get(edge.source);
    const target = positions.get(edge.target);
    if (!source || !target || !edge.data) return edge;
    const handles = getHandles(
      edge.data,
      source,
      target,
      edge.source === edge.target,
    );
    if (
      handles.sourceHandle === edge.sourceHandle &&
      handles.targetHandle === edge.targetHandle
    ) {
      return edge;
    }
    hasChanged = true;
    return { ...edge, ...handles };
  });

  // The same array keeps React from drawing again while a node is dragged.
  return hasChanged ? updated : edges;
}
