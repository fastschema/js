import { useCallback, useEffect, useMemo } from "react";
import { useEdgesState, useNodesState } from "reactflow";

import { isSameRelation } from "../hover-context";
import { getLayoutedElements, updateEdgesForMovedNode } from "../layout-utils";

import type { RelationEdgeData, RelationEnds, SchemaNodeData } from "../types";
import type { SchemaDefinition } from "fastschema";
import type { Edge } from "reactflow";

export const getRelationEnds = (
  edge: Edge<RelationEdgeData>,
): RelationEnds => ({
  source: edge.source,
  target: edge.target,
  sourceField: edge.data?.sourceField ?? "",
  targetField: edge.data?.targetField ?? "",
});

/**
 * Marks the line of the relation and writes both field names on it. It keeps
 * its z-index: another one moves the line to a new element, which ends the
 * hover and starts it again without end.
 */
const highlight = (edge: Edge<RelationEdgeData>): Edge<RelationEdgeData> => {
  const { source, sourceField, target, targetField } = getRelationEnds(edge);
  return {
    ...edge,
    label: `${source}.${sourceField}  ${edge.label}  ${target}.${targetField}`,
    labelStyle: { ...edge.labelStyle, fill: "var(--foreground)" },
    style: {
      ...edge.style,
      stroke: "var(--relation-line-hover)",
      strokeWidth: 2.5,
    },
  };
};

export function useDiagram(
  schemas: SchemaDefinition[],
  hovered: RelationEnds | null,
) {
  const layout = useMemo(() => getLayoutedElements(schemas), [schemas]);
  const [nodes, setNodes, onNodesChange] = useNodesState<SchemaNodeData>(
    layout.nodes,
  );
  const [edges, setEdges] = useEdgesState<RelationEdgeData>(layout.edges);

  const resetLayout = useCallback(() => {
    setNodes(layout.nodes);
    setEdges(layout.edges);
  }, [layout, setEdges, setNodes]);

  useEffect(resetLayout, [resetLayout]);

  // The lines leave a schema on the side of the other one.
  useEffect(() => {
    setEdges((current) => updateEdgesForMovedNode(nodes, current));
  }, [nodes, setEdges]);

  const shownEdges = useMemo(
    () =>
      hovered
        ? edges.map((edge) =>
            isSameRelation(hovered, getRelationEnds(edge))
              ? highlight(edge)
              : edge,
          )
        : edges,
    [edges, hovered],
  );

  return { nodes, edges: shownEdges, onNodesChange, resetLayout };
}
