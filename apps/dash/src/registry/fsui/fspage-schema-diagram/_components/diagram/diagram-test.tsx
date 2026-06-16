/**
 * Beautiful Schema Diagram — Fresh implementation
 *
 * Uses Dagre for intelligent relationship-aware layout with LR (left-to-right)
 * direction, smoothstep edges, MiniMap, and color-coded relation types.
 * Completely self-contained — does not import from layout-utils.ts.
 */
import {
  ReactFlow,
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlowProvider,
  ConnectionMode,
  MarkerType,
} from "@xyflow/react";
import dagre from "dagre";
import { useMemo } from "react";
import "@xyflow/react/dist/style.css";

import { demoSchema } from "@/routes/private/agent/_components/demo";

import { NODE_WIDTH, FIELD_HEIGHT, NODE_HEIGHT_BASE } from "./constants";
import { SchemaNode } from "./schema-node";

import type { SchemaNodeData, RelationEdgeData } from "./types";
import type { Node, Edge } from "@xyflow/react";
import type { SchemaDefinition } from "fastschema";

// ============================================================================
// Node types
// ============================================================================

const nodeTypes = {
  schemaNode: SchemaNode,
};

// ============================================================================
// Layout constants
// ============================================================================

const LAYOUT_CONFIG = {
  rankdir: "LR" as const,
  ranksep: 120, // Generous horizontal spacing between ranks
  nodesep: 50, // Vertical spacing between nodes in the same rank
  edgesep: 25, // Edge spacing
  marginx: 40,
  marginy: 40,
};

const ORPHAN_GAP_X = 60;
const ORPHAN_GAP_Y = 40;
const ORPHAN_COLUMNS = 5;
const COMPONENT_GAP = 120; // Gap between connected components

// ============================================================================
// Relation styling
// ============================================================================

/** Direct color values — no CSS vars needed, fully self-contained */
const RELATION_STYLE = {
  o2o: { color: "#8b5cf6", label: "1:1" }, // Purple
  o2m: { color: "#10b981", label: "1:n" }, // Emerald
  m2m: { color: "#f43f5e", label: "n:n" }, // Rose
  default: { color: "#94a3b8", label: "" }, // Slate
} as const;

function getRelStyle(type: string) {
  return (
    RELATION_STYLE[type as keyof typeof RELATION_STYLE] ||
    RELATION_STYLE.default
  );
}

// ============================================================================
// Dagre layout
// ============================================================================

function getNodeHeight(fieldCount: number): number {
  return NODE_HEIGHT_BASE + fieldCount * FIELD_HEIGHT;
}

/**
 * Find connected components using BFS.
 * Schemas linked by relations form a component; isolated schemas become orphans.
 */
function findConnectedComponents(schemas: SchemaDefinition[]) {
  const nameSet = new Set(schemas.map((s) => s.name));
  const adj = new Map<string, Set<string>>();
  for (const s of schemas) adj.set(s.name, new Set());

  for (const schema of schemas) {
    for (const field of schema.fields) {
      if (
        field.type === "relation" &&
        field.relation &&
        nameSet.has(field.relation.schema)
      ) {
        adj.get(schema.name)?.add(field.relation.schema);
        adj.get(field.relation.schema)?.add(schema.name);
      }
    }
  }

  const visited = new Set<string>();
  const components: SchemaDefinition[][] = [];
  const schemaMap = new Map(schemas.map((s) => [s.name, s]));

  for (const schema of schemas) {
    if (visited.has(schema.name)) continue;
    const neighbors = adj.get(schema.name);
    if (neighbors?.size === 0) continue; // Skip orphans here

    // BFS
    const queue = [schema.name];
    const component: string[] = [];
    visited.add(schema.name);

    while (queue.length > 0) {
      const current = queue.shift();
      if (!current) continue;
      component.push(current);
      for (const neighbor of adj.get(current) ?? []) {
        if (!visited.has(neighbor)) {
          visited.add(neighbor);
          queue.push(neighbor);
        }
      }
    }

    components.push(
      component
        .map((name) => schemaMap.get(name))
        .filter((s): s is SchemaDefinition => !!s),
    );
  }

  const orphans = schemas.filter((s) => !visited.has(s.name));
  // Sort components by size (largest first) for visual hierarchy
  components.sort((a, b) => b.length - a.length);

  return { components, orphans };
}

/**
 * Lay out a single connected component using Dagre.
 */
function layoutComponent(
  schemas: SchemaDefinition[],
  allSchemas: SchemaDefinition[],
): { nodes: Node<SchemaNodeData>[]; width: number; height: number } {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph(LAYOUT_CONFIG);

  // Add nodes
  for (const schema of schemas) {
    const h = getNodeHeight(schema.fields.length);
    g.setNode(schema.name, { width: NODE_WIDTH, height: h });
  }

  // Add edges based on relations
  for (const schema of schemas) {
    for (const field of schema.fields) {
      if (
        field.type === "relation" &&
        field.relation &&
        schemas.some((s) => s.name === field.relation?.schema)
      ) {
        g.setEdge(schema.name, field.relation.schema);
      }
    }
  }

  dagre.layout(g);

  const nodes: Node<SchemaNodeData>[] = schemas.map((schema) => {
    const n = g.node(schema.name);
    const h = getNodeHeight(schema.fields.length);
    return {
      id: schema.name,
      type: "schemaNode",
      position: { x: n.x - NODE_WIDTH / 2, y: n.y - h / 2 },
      data: {
        schema,
        schemas: allSchemas,
        hoveredField: null,
        hoveredRelation: null,
        readOnly: true,
      },
    };
  });

  // Compute bounding box
  const graph = g.graph();
  return {
    nodes,
    width: (graph.width ?? 800) + LAYOUT_CONFIG.marginx * 2,
    height: (graph.height ?? 600) + LAYOUT_CONFIG.marginy * 2,
  };
}

/**
 * Lay out orphan schemas in a compact grid placed below all components.
 */
function layoutOrphans(
  orphans: SchemaDefinition[],
  allSchemas: SchemaDefinition[],
  startY: number,
): Node<SchemaNodeData>[] {
  if (orphans.length === 0) return [];

  const rowMaxHeights: number[] = [];
  for (let i = 0; i < orphans.length; i++) {
    const row = Math.floor(i / ORPHAN_COLUMNS);
    const h = getNodeHeight(orphans[i].fields.length);
    if (!rowMaxHeights[row] || h > rowMaxHeights[row]) rowMaxHeights[row] = h;
  }

  return orphans.map((schema, idx) => {
    const col = idx % ORPHAN_COLUMNS;
    const row = Math.floor(idx / ORPHAN_COLUMNS);

    let y = startY;
    for (let r = 0; r < row; r++) y += (rowMaxHeights[r] || 200) + ORPHAN_GAP_Y;

    return {
      id: schema.name,
      type: "schemaNode",
      position: { x: col * (NODE_WIDTH + ORPHAN_GAP_X), y },
      data: {
        schema,
        schemas: allSchemas,
        hoveredField: null,
        hoveredRelation: null,
        readOnly: true,
      },
    };
  });
}

/**
 * Build all nodes with intelligent layout:
 * 1. Group related schemas into connected components
 * 2. Layout each component with Dagre (LR direction)
 * 3. Stack components vertically with generous gaps
 * 4. Place orphan schemas in a grid below
 */
function buildLayoutedNodes(
  schemas: SchemaDefinition[],
): Node<SchemaNodeData>[] {
  const { components, orphans } = findConnectedComponents(schemas);

  const allNodes: Node<SchemaNodeData>[] = [];
  let currentY = 0;

  for (const component of components) {
    const { nodes, height } = layoutComponent(component, schemas);

    // Offset nodes by currentY
    for (const node of nodes) {
      node.position.y += currentY;
      allNodes.push(node);
    }

    currentY += height + COMPONENT_GAP;
  }

  // Add orphans below all components
  const orphanNodes = layoutOrphans(orphans, schemas, currentY);
  allNodes.push(...orphanNodes);

  return allNodes;
}

// ============================================================================
// Edge building
// ============================================================================

function buildRelationEdges(
  schemas: SchemaDefinition[],
  nodes: Node<SchemaNodeData>[],
): Edge<RelationEdgeData>[] {
  const edges: Edge<RelationEdgeData>[] = [];
  const nodePositions = new Map(nodes.map((n) => [n.id, n.position]));
  const processedEdges = new Set<string>();

  for (const schema of schemas) {
    for (const field of schema.fields) {
      if (field.type !== "relation" || !field.relation) continue;

      const sourcePos = nodePositions.get(schema.name);
      const targetPos = nodePositions.get(field.relation.schema);
      if (!sourcePos || !targetPos) continue;

      const edgeId = `${schema.name}-${field.name}-${field.relation.schema}-${field.relation.field}`;
      const reverseId = `${field.relation.schema}-${field.relation.field}-${schema.name}-${field.name}`;
      if (processedEdges.has(reverseId)) continue;
      processedEdges.add(edgeId);

      // Determine handle sides based on relative positions
      const sourceIsLeft = sourcePos.x < targetPos.x;
      const sourceHandle = sourceIsLeft
        ? `${field.name}-right`
        : `${field.name}-left`;
      const targetHandle = sourceIsLeft
        ? `${field.relation.field}-left`
        : `${field.relation.field}-right`;

      const relType = field.relation.type;
      const style = getRelStyle(relType);
      const isOwner = field.relation.owner === true;
      const isM2M = relType === "m2m";

      const edge: Edge<RelationEdgeData> = {
        id: edgeId,
        source: schema.name,
        target: field.relation.schema,
        sourceHandle,
        targetHandle,
        type: "smoothstep",
        animated: false,
        label: style.label,
        labelStyle: {
          fontSize: 9,
          fontWeight: 600,
          fill: style.color,
          letterSpacing: "0.05em",
        },
        labelBgStyle: {
          fill: "var(--background, #fff)",
          fillOpacity: 0.85,
          rx: 4,
          ry: 4,
        },
        labelBgPadding: [6, 3] as [number, number],
        labelBgBorderRadius: 4,
        style: {
          stroke: style.color,
          strokeWidth: 1.5,
          opacity: 0.7,
        },
        data: {
          sourceField: field.name,
          targetField: field.relation.field,
          relationType: relType,
          relationColor: style.color,
        },
      };

      // Markers — direction arrows
      if (isM2M) {
        edge.markerStart = {
          type: MarkerType.ArrowClosed,
          color: style.color,
          width: 10,
          height: 10,
        };
        edge.markerEnd = {
          type: MarkerType.ArrowClosed,
          color: style.color,
          width: 10,
          height: 10,
        };
      } else if (isOwner) {
        edge.markerEnd = {
          type: MarkerType.ArrowClosed,
          color: style.color,
          width: 10,
          height: 10,
        };
      } else {
        edge.markerStart = {
          type: MarkerType.ArrowClosed,
          color: style.color,
          width: 12,
          height: 12,
        };
      }

      edges.push(edge);
    }
  }

  return edges;
}

// ============================================================================
// MiniMap node color
// ============================================================================

function getMiniMapNodeColor(node: Node): string {
  const data = node.data as SchemaNodeData | undefined;
  if (!data?.schema) return "#e2e8f0";

  // Color nodes that have relations differently
  const hasRelations = data.schema.fields.some(
    (f) => f.type === "relation" && f.relation,
  );
  return hasRelations ? "#8b5cf6" : "#64748b";
}

// ============================================================================
// Component
// ============================================================================

/** Custom CSS for edge hover animation and diagram polish */
const diagramStyles = `
  .react-flow__edge:hover .react-flow__edge-path {
    stroke-width: 2.5 !important;
    opacity: 1 !important;
    filter: drop-shadow(0 0 3px currentColor);
  }
  .react-flow__edge:hover .react-flow__edge-textbg {
    fill-opacity: 1 !important;
  }
  .react-flow__edge-path {
    transition: stroke-width 0.2s ease, opacity 0.2s ease;
  }
  .react-flow__minimap {
    border-radius: 8px;
    border: 1px solid hsl(var(--border, 220 13% 91%));
    overflow: hidden;
    box-shadow: 0 2px 8px rgba(0,0,0,0.08);
  }
  .react-flow__controls {
    border-radius: 8px;
    border: 1px solid hsl(var(--border, 220 13% 91%));
    box-shadow: 0 2px 8px rgba(0,0,0,0.08);
    overflow: hidden;
  }
  .react-flow__controls button {
    border-bottom: 1px solid hsl(var(--border, 220 13% 91%));
  }
  .react-flow__controls button:last-child {
    border-bottom: none;
  }
`;

function DiagramTestInner() {
  const { nodes, edges } = useMemo(() => {
    const _nodes = buildLayoutedNodes(demoSchema);
    const _edges = buildRelationEdges(demoSchema, _nodes);
    return { nodes: _nodes, edges: _edges };
  }, []);

  return (
    <div style={{ width: "100%", height: "100vh" }}>
      <style>{diagramStyles}</style>
      <ReactFlow
        defaultNodes={nodes}
        defaultEdges={edges}
        nodeTypes={nodeTypes}
        connectionMode={ConnectionMode.Loose}
        fitView
        fitViewOptions={{ padding: 0.3 }}
        minZoom={0.05}
        maxZoom={2}
        proOptions={{ hideAttribution: true }}
        defaultEdgeOptions={{
          type: "smoothstep",
        }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={1}
          color="hsl(var(--muted-foreground, 220 9% 46%) / 0.15)"
        />
        <Controls
          position="bottom-left"
          showInteractive={false}
        />
        <MiniMap
          nodeColor={getMiniMapNodeColor}
          nodeStrokeWidth={1}
          position="bottom-right"
          pannable
          zoomable
          style={{
            width: 160,
            height: 100,
            backgroundColor: "hsl(var(--background, 0 0% 100%))",
          }}
        />
      </ReactFlow>
    </div>
  );
}

export function DiagramTest() {
  return (
    <ReactFlowProvider>
      <DiagramTestInner />
    </ReactFlowProvider>
  );
}
