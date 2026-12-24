import dagre from "dagre";

import {
  COMPONENT_GAP,
  DAGRE_OPTIONS,
  getNodeHeight,
  NODE_WIDTH,
} from "./constants";
import {
  buildEdges,
  computeBoundingBox,
  findConnectedComponents,
  translateNodes,
  type BoundingBox,
} from "./graph-utils";

import type { LayoutedElements, SchemaNodeData } from "./types";
import type { SchemaDefinition } from "fastschema";
import type { Node } from "reactflow";

// ============================================================================
// Single-Component Dagre Layout
// ============================================================================

/**
 * Layout a single connected component of schemas using dagre.
 * Returns nodes positioned relative to the component's local origin.
 */
function layoutComponent(
  schemas: SchemaDefinition[],
  direction: "TB" | "LR",
): Node<SchemaNodeData>[] {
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
      const { relation } = field;
      // Both schemas describe a relation. The side with one record comes first,
      // and a relation of a schema to itself does not change the layout.
      if (
        relation &&
        relation.schema !== schema.name &&
        (relation.owner || relation.type !== "o2m") &&
        schemas.some((s) => s.name === relation.schema) &&
        !dagreGraph.hasEdge(relation.schema, schema.name)
      ) {
        dagreGraph.setEdge(schema.name, relation.schema);
      }
    }
  }

  dagre.layout(dagreGraph);

  return schemas.map((schema) => {
    const nodeWithPosition = dagreGraph.node(schema.name);
    const height = getNodeHeight(schema.fields.length);
    return {
      id: schema.name,
      type: "schemaNode",
      position: {
        x: nodeWithPosition.x - NODE_WIDTH / 2,
        y: nodeWithPosition.y - height / 2,
      },
      // With a known size, the first view does not have to wait for a
      // measurement.
      width: NODE_WIDTH,
      height,
      data: { schema },
    };
  });
}

// ============================================================================
// Row-Based Component Packing
// ============================================================================

// Rows are at least this wide, about three schemas with their relations.
const MIN_ROW_WIDTH = 1500;

interface LayoutedComponent {
  nodes: Node<SchemaNodeData>[];
  bb: BoundingBox;
}

/**
 * Arrange pre-layouted components in rows (left-to-right, top-to-bottom).
 * Similar to CSS flex-wrap: wrap.
 */
function arrangeComponentsInGrid(layouted: LayoutedComponent[]): void {
  const maxWidth = Math.max(
    MIN_ROW_WIDTH,
    ...layouted.map(({ bb }) => bb.width),
  );
  let rowX = 0;
  let rowY = 0;
  let rowMaxHeight = 0;

  for (const comp of layouted) {
    // Wrap to next row if this component would exceed the max width
    if (rowX > 0 && rowX + comp.bb.width > maxWidth) {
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
 * Places the schemas:
 * 1. Schemas linked by relations form a group, others are a group of their own.
 * 2. dagre places the schemas of each group.
 * 3. The groups are arranged in rows, the largest first.
 */
export function getLayoutedElements(
  schemas: SchemaDefinition[],
  direction: "TB" | "LR" = "LR",
): LayoutedElements {
  if (schemas.length === 0) {
    return { nodes: [], edges: [] };
  }

  const { components, orphans } = findConnectedComponents(schemas);
  const groups = [...components, ...orphans.map((schema) => [schema])].map(
    (group) => {
      const nodes = layoutComponent(group, direction);
      return { nodes, bb: computeBoundingBox(nodes) };
    },
  );
  arrangeComponentsInGrid(groups);

  const nodes = groups.flatMap((group) => group.nodes);
  // The sides of the lines depend on the final positions.
  return { nodes, edges: buildEdges(schemas, nodes) };
}
