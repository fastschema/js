import dagre from "dagre";
import { MarkerType } from "reactflow";

import type { SchemaFile } from "./schema";
import type { Node, Edge } from "reactflow";

const NODE_WIDTH = 240;
const NODE_HEIGHT_BASE = 60;
const FIELD_HEIGHT = 28;

export const getNodeHeight = (fieldsCount: number): number => {
  return NODE_HEIGHT_BASE + fieldsCount * FIELD_HEIGHT;
};

export interface LayoutedElements {
  nodes: Node[];
  edges: Edge[];
}

export const getLayoutedElements = (
  schemas: SchemaFile[],
  direction: "TB" | "LR" = "LR",
): LayoutedElements => {
  const dagreGraph = new dagre.graphlib.Graph();
  dagreGraph.setDefaultEdgeLabel(() => ({}));

  dagreGraph.setGraph({
    rankdir: direction,
    ranksep: 100,
    nodesep: 60,
    edgesep: 30,
  });

  // Add nodes
  for (const file of schemas) {
    const height = getNodeHeight(file.schema.fields.length);
    dagreGraph.setNode(file.schema.name, { width: NODE_WIDTH, height });
  }

  // Add edges based on relations
  for (const file of schemas) {
    for (const field of file.schema.fields) {
      if (field.type === "relation" && field.relation) {
        dagreGraph.setEdge(file.schema.name, field.relation.schema);
      }
    }
  }

  dagre.layout(dagreGraph);

  const nodes: Node[] = schemas.map((file) => {
    const nodeWithPosition = dagreGraph.node(file.schema.name);
    const height = getNodeHeight(file.schema.fields.length);

    return {
      id: file.schema.name,
      type: "schemaNode",
      position: {
        x: nodeWithPosition.x - NODE_WIDTH / 2,
        y: nodeWithPosition.y - height / 2,
      },
      data: {
        schema: file.schema,
        schemas,
      },
    };
  });

  // Create edges with proper source and target handles based on node positions
  const edges: Edge[] = [];
  const nodePositions = new Map(nodes.map((n) => [n.id, n.position]));

  for (const file of schemas) {
    for (const [, field] of file.schema.fields.entries()) {
      if (field.type === "relation" && field.relation) {
        const sourcePos = nodePositions.get(file.schema.name);
        const targetPos = nodePositions.get(field.relation.schema);

        if (sourcePos && targetPos) {
          // Determine which side to connect based on relative positions
          const sourceIsLeft = sourcePos.x < targetPos.x;

          const sourceHandle = sourceIsLeft
            ? `${field.name}-right`
            : `${field.name}-left`;
          const targetHandle = sourceIsLeft
            ? `${field.relation.field}-left`
            : `${field.relation.field}-right`;

          const edgeId = `${file.schema.name}-${field.name}-${field.relation.schema}-${field.relation.field}`;

          // Check if reverse edge already exists
          const reverseEdgeId = `${field.relation.schema}-${field.relation.field}-${file.schema.name}-${field.name}`;
          if (!edges.some((e) => e.id === reverseEdgeId)) {
            const relationLabel =
              {
                o2o: "1:1",
                o2m: "1:n",
                m2o: "n:1",
                m2m: "n:n",
              }[field.relation.type] || field.relation.type;

            const relationColor =
              {
                o2o: "hsl(var(--relation-o2o))",
                o2m: "hsl(var(--relation-o2m))",
                m2o: "hsl(var(--relation-m2o))",
                m2m: "hsl(var(--relation-m2m))",
              }[field.relation.type] || "hsl(var(--relation-line))";
            const isOwner = field.relation.owner === true;
            const isM2M = field.relation.type === "m2m";

            // For m2m: arrows on both ends
            // For others: arrow points to non-owner side (owner is source/root)
            const edgeConfig: Edge = {
              id: edgeId,
              source: file.schema.name,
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
                relationType: field.relation.type,
                relationColor,
              },
            };

            if (isM2M) {
              // m2m: arrows on both ends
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
              // Owner side is source (root), arrow points to target (non-owner)
              edgeConfig.markerEnd = {
                type: MarkerType.ArrowClosed,
                color: relationColor,
                width: 10,
                height: 10,
              };
            } else {
              // Non-owner side: arrow points back to source (owner)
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
    }
  }

  return { nodes, edges };
};

export const updateEdgesForMovedNode = (
  nodes: Node[],
  edges: Edge[],
  _schemas: SchemaFile[],
): Edge[] => {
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
};

export const getFieldIndexInNode = (
  schema: SchemaFile,
  fieldName: string,
): number => {
  return schema.schema.fields.findIndex((f) => f.name === fieldName);
};
