import dagre from "dagre";
import { MarkerType } from "reactflow";

import {
  COMPONENT_GAP,
  DAGRE_OPTIONS,
  getNodeHeight,
  getRelationColor,
  getRelationLabel,
  NODE_WIDTH,
  ORPHAN_COLUMNS,
} from "./constants";

import type {
  LayoutedElements,
  RelationEdgeData,
  SchemaNodeData,
} from "./types";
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
function findConnectedComponents(schemas: SchemaDefinition[]): {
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
        adjacency.get(schema.name)!.add(field.relation.schema);
        adjacency.get(field.relation.schema)!.add(schema.name);
      }
    }
  }

  // Separate orphans (no edges) from connected schemas
  const orphans: SchemaDefinition[] = [];
  const connectedSchemaNames = new Set<string>();

  for (const schema of schemas) {
    if (adjacency.get(schema.name)!.size === 0) {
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
      const current = queue.shift()!;
      component.push(schemaMap.get(current)!);

      for (const neighbor of adjacency.get(current)!) {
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

interface BoundingBox {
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
function computeBoundingBox(nodes: Node<SchemaNodeData>[]): BoundingBox {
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
function translateNodes(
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
// Single-Component Dagre Layout
// ============================================================================

/**
 * Layout a single connected component of schemas using dagre.
 * Returns nodes and edges positioned relative to the component's local origin.
 */
function layoutComponent(
  schemas: SchemaDefinition[],
  allSchemas: SchemaDefinition[],
  direction: "TB" | "LR" = "LR",
): LayoutedElements {
  const dagreGraph = new dagre.graphlib.Graph();
  dagreGraph.setDefaultEdgeLabel(() => ({}));
  dagreGraph.setGraph({
    ...DAGRE_OPTIONS,
    rankdir: direction,
  });

  for (const schema of schemas) {
    const height = getNodeHeight(schema.fields.length);
    dagreGraph.setNode(schema.name, { width: NODE_WIDTH, height });
  }

  for (const schema of schemas) {
    for (const field of schema.fields) {
      if (
        field.type === "relation" &&
        field.relation && // Only add edges within this component
        schemas.some((s) => s.name === field.relation!.schema)
      ) {
        dagreGraph.setEdge(schema.name, field.relation.schema);
      }
    }
  }

  dagre.layout(dagreGraph);

  const nodes: Node<SchemaNodeData>[] = schemas.map((schema) => {
    const nodeWithPosition = dagreGraph.node(schema.name);
    const height = getNodeHeight(schema.fields.length);
    return {
      id: schema.name,
      type: "schemaNode",
      position: {
        x: nodeWithPosition.x - NODE_WIDTH / 2,
        y: nodeWithPosition.y - height / 2,
      },
      data: {
        schema,
        schemas: allSchemas,
        hoveredField: null,
        hoveredRelation: null,
      },
    };
  });

  const edges = buildEdges(schemas, nodes);

  return { nodes, edges };
}

// ============================================================================
// Edge Creation
// ============================================================================

/**
 * Create edges with proper source/target handles based on relative node positions.
 */
function buildEdges(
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

// ============================================================================
// Orphan Grid Layout
// ============================================================================

/**
 * Layout orphan schemas (no relations) in a compact grid.
 */
function layoutOrphans(
  orphans: SchemaDefinition[],
  allSchemas: SchemaDefinition[],
): Node<SchemaNodeData>[] {
  const columns = Math.min(ORPHAN_COLUMNS, orphans.length);
  const colGap = NODE_WIDTH + 20;
  const nodes: Node<SchemaNodeData>[] = [];

  let col = 0;
  let rowMaxHeight = 0;
  let currentY = 0;

  for (const schema of orphans) {
    const height = getNodeHeight(schema.fields.length);

    nodes.push({
      id: schema.name,
      type: "schemaNode",
      position: {
        x: col * colGap,
        y: currentY,
      },
      data: {
        schema,
        schemas: allSchemas,
        hoveredField: null,
        hoveredRelation: null,
      },
    });

    rowMaxHeight = Math.max(rowMaxHeight, height);
    col++;

    if (col >= columns) {
      col = 0;
      currentY += rowMaxHeight + 30;
      rowMaxHeight = 0;
    }
  }

  return nodes;
}

// ============================================================================
// Row-Based Component Packing
// ============================================================================

/**
 * Max width for a row of components. Components are placed left-to-right
 * and wrap to the next row when this width would be exceeded.
 * Tuned so that 2-3 medium components fit side-by-side.
 */
const MAX_ROW_WIDTH = 2400;

interface LayoutedComponent {
  nodes: Node<SchemaNodeData>[];
  edges: Edge<RelationEdgeData>[];
  bb: BoundingBox;
}

/**
 * Arrange pre-layouted components in rows (left-to-right, top-to-bottom).
 * Similar to CSS flex-wrap: wrap.
 */
function arrangeComponentsInGrid(layouted: LayoutedComponent[]): void {
  let rowX = 0;
  let rowY = 0;
  let rowMaxHeight = 0;

  for (const comp of layouted) {
    // Wrap to next row if this component would exceed the max width
    if (rowX > 0 && rowX + comp.bb.width > MAX_ROW_WIDTH) {
      rowX = 0;
      rowY += rowMaxHeight + COMPONENT_GAP;
      rowMaxHeight = 0;
    }

    translateNodes(comp.nodes, rowX, rowY);

    // Update bounding box after translation
    comp.bb = computeBoundingBox(comp.nodes);

    rowX += comp.bb.width + COMPONENT_GAP;
    rowMaxHeight = Math.max(rowMaxHeight, comp.bb.height);
  }
}

// ============================================================================
// Main Layout Function
// ============================================================================

/**
 * Calculate layout using connected-component extraction + dagre + grid arrangement.
 *
 * Strategy:
 * 1. Find connected components (groups of schemas linked by relations)
 * 2. Layout each component independently with dagre
 * 3. Arrange component bounding boxes in rows (left-to-right, wrapping)
 * 4. Place orphan schemas (no relations) in a compact grid below the components
 */
export function getLayoutedElements(
  schemas: SchemaDefinition[],
  direction: "TB" | "LR" = "LR",
): LayoutedElements {
  if (schemas.length === 0) {
    return { nodes: [], edges: [] };
  }

  const { components, orphans } = findConnectedComponents(schemas);

  // Layout each component independently
  const layoutedComponents: LayoutedComponent[] = components.map(
    (component) => {
      const { nodes, edges } = layoutComponent(component, schemas, direction);
      const bb = computeBoundingBox(nodes);
      return { nodes, edges, bb };
    },
  );

  // Arrange components in a 2D grid (row-based packing)
  arrangeComponentsInGrid(layoutedComponents);

  const allNodes: Node<SchemaNodeData>[] = [];
  for (const comp of layoutedComponents) {
    allNodes.push(...comp.nodes);
  }

  // Find the bottom of all components to place orphans below
  const componentsBB = computeBoundingBox(allNodes);
  const orphanStartY =
    allNodes.length > 0 ? componentsBB.maxY + COMPONENT_GAP : 0;

  // Layout orphans in a grid below all components
  if (orphans.length > 0) {
    const orphanNodes = layoutOrphans(orphans, schemas);
    translateNodes(orphanNodes, 0, orphanStartY);
    allNodes.push(...orphanNodes);
  }

  // Rebuild all edges with updated node positions (handles depend on final positions)
  const finalEdges = buildEdges(schemas, allNodes);

  return { nodes: allNodes, edges: finalEdges };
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
