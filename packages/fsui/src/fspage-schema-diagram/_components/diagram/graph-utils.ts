import { MarkerType } from "reactflow";

import { getNodeHeight, getRelationColor, getRelationLabel, NODE_WIDTH } from "./constants";

import type { RelationEdgeData, SchemaNodeData } from "./types";
import type { FieldDefinition, SchemaDefinition } from "fastschema";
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
      if (
        field.type === "relation" &&
        field.relation &&
        schemaMap.has(field.relation.schema)
      ) {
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

/**
 * Create edges with proper source/target handles based on relative node positions.
 */
export function buildEdges(
  schemas: SchemaDefinition[],
  nodes: Node<SchemaNodeData>[],
): Edge<RelationEdgeData>[] {
  const edges: Edge<RelationEdgeData>[] = [];
  const nodePositions = new Map(nodes.map((n) => [n.id, n.position]));
  const processedEdges = new Set<string>();

  for (const schema of schemas) {
    for (const field of schema.fields) {
      if (field.type === "relation" && field.relation) {
        const sourcePos = nodePositions.get(schema.name);
        const targetPos = nodePositions.get(field.relation.schema);

        if (!sourcePos || !targetPos) continue;

        const edgeId = `${schema.name}-${field.name}-${field.relation.schema}-${field.relation.field}`;
        const reverseEdgeId = `${field.relation.schema}-${field.relation.field}-${schema.name}-${field.name}`;

        if (processedEdges.has(reverseEdgeId)) continue;
        processedEdges.add(edgeId);

        const sourceIsLeft = sourcePos.x < targetPos.x;
        const sourceHandle = sourceIsLeft
          ? `${field.name}-right`
          : `${field.name}-left`;
        const targetHandle = sourceIsLeft
          ? `${field.relation.field}-left`
          : `${field.relation.field}-right`;

        const relationType = field.relation.type;
        const relationColor = getRelationColor(relationType);
        const relationLabel = getRelationLabel(relationType);
        const isOwner = field.relation.owner === true;
        const isM2M = relationType === "m2m";

        const edgeConfig: Edge<RelationEdgeData> = {
          id: edgeId,
          source: schema.name,
          target: field.relation.schema,
          sourceHandle,
          targetHandle,
          type: "default",
          animated: false,
          label: relationLabel,
          labelStyle: {
            fontSize: 10,
            fontWeight: 500,
            fill: "var(--muted-foreground)",
          },
          labelBgStyle: {
            fill: "var(--background)",
            fillOpacity: 0.9,
          },
          labelBgPadding: [4, 2] as [number, number],
          labelBgBorderRadius: 4,
          style: {
            stroke: relationColor,
            strokeWidth: 1.5,
          },
          data: {
            sourceField: field.name,
            targetField: field.relation.field,
            relationType,
            relationColor,
          },
        };

        if (isM2M) {
          edgeConfig.markerStart = {
            type: MarkerType.ArrowClosed,
            color: relationColor,
            width: 10,
            height: 10,
          };
          edgeConfig.markerEnd = {
            type: MarkerType.ArrowClosed,
            color: relationColor,
            width: 10,
            height: 10,
          };
        } else if (isOwner) {
          edgeConfig.markerEnd = {
            type: MarkerType.ArrowClosed,
            color: relationColor,
            width: 10,
            height: 10,
          };
        } else {
          edgeConfig.markerStart = {
            type: MarkerType.ArrowClosed,
            color: relationColor,
            width: 10,
            height: 10,
          };
        }

        edges.push(edgeConfig);
      }
    }
  }

  return edges;
}

/**
 * Update edge handles when nodes are moved
 */
export function updateEdgesForMovedNode(
  nodes: Node[],
  edges: Edge<RelationEdgeData>[],
): Edge<RelationEdgeData>[] {
  const nodePositions = new Map(nodes.map((n) => [n.id, n.position]));

  return edges.map((edge) => {
    const sourcePos = nodePositions.get(edge.source);
    const targetPos = nodePositions.get(edge.target);

    if (!sourcePos || !targetPos || !edge.data) return edge;

    const sourceIsLeft = sourcePos.x < targetPos.x;
    const sourceHandle = sourceIsLeft
      ? `${edge.data.sourceField}-right`
      : `${edge.data.sourceField}-left`;
    const targetHandle = sourceIsLeft
      ? `${edge.data.targetField}-left`
      : `${edge.data.targetField}-right`;

    return {
      ...edge,
      sourceHandle,
      targetHandle,
    };
  });
}

/**
 * Get the index of a field in a schema
 */
export function getFieldIndexInSchema(
  schema: SchemaDefinition,
  fieldName: string,
): number {
  return schema.fields.findIndex((f: FieldDefinition) => f.name === fieldName);
}
