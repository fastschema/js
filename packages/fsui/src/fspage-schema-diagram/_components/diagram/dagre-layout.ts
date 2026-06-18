import dagre from "dagre";

import {
  COMPONENT_GAP,
  DAGRE_OPTIONS,
  getNodeHeight,
  NODE_WIDTH,
  ORPHAN_COLUMNS,
} from "./constants";
import {
  buildEdges,
  computeBoundingBox,
  findConnectedComponents,
  translateNodes,
  type BoundingBox,
} from "./graph-utils";

import type {
  LayoutedElements,
  RelationEdgeData,
  SchemaNodeData,
} from "./types";
import type { SchemaDefinition } from "fastschema";
import type { Edge, Node } from "reactflow";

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
      const relation = field.relation;
      // Only add edges within this component
      if (
        field.type === "relation" &&
        relation &&
        schemas.some((s) => s.name === relation.schema)
      ) {
        dagreGraph.setEdge(schema.name, relation.schema);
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
