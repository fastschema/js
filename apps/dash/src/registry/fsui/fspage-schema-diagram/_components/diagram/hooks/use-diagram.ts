import { useCallback, useEffect, useRef } from "react";
import { useNodesState, useEdgesState } from "reactflow";

import { getLayoutedElements, updateEdgesForMovedNode } from "../layout-utils";

import type {
  DiagramCallbacks,
  HoveredRelation,
  RelationEdgeData,
  SchemaNodeData,
} from "../types";
import type { FieldDefinition, SchemaDefinition } from "fastschema";
import type { Edge, Node, NodeChange } from "reactflow";

interface UseDiagramOptions extends DiagramCallbacks {
  schemas: SchemaDefinition[];
  readOnly?: boolean;
  hoveredField: string | null;
  hoveredRelation: HoveredRelation | null;
  onFieldHover: (
    schemaName: string,
    fieldName: string | null,
    field: FieldDefinition | null,
  ) => void;
}

export function useDiagram({
  schemas,
  readOnly = false,
  hoveredField,
  hoveredRelation,
  onEditSchema,
  onAddField,
  onEditField,
  onDeleteField,
  onFieldHover,
}: UseDiagramOptions) {
  const [nodes, setNodes, onNodesChange] = useNodesState<SchemaNodeData>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<RelationEdgeData>([]);

  // Use refs for callbacks to avoid re-running layout effect
  const callbacksRef = useRef({
    onEditSchema,
    onAddField,
    onEditField,
    onDeleteField,
    onFieldHover,
  });

  // Update refs when callbacks change
  useEffect(() => {
    callbacksRef.current = {
      onEditSchema,
      onAddField,
      onEditField,
      onDeleteField,
      onFieldHover,
    };
  }, [onEditSchema, onAddField, onEditField, onDeleteField, onFieldHover]);

  // Create stable callback handlers that use refs
  const handleEditSchema = useCallback(
    (schema: SchemaDefinition) => {
      if (!readOnly) {
        callbacksRef.current.onEditSchema?.(schema);
      }
    },
    [readOnly],
  );

  const handleAddField = useCallback(
    (schemaName: string) => {
      if (!readOnly) {
        callbacksRef.current.onAddField?.(schemaName);
      }
    },
    [readOnly],
  );

  const handleEditField = useCallback(
    (schemaName: string, field: FieldDefinition) => {
      if (!readOnly) {
        callbacksRef.current.onEditField?.(schemaName, field);
      }
    },
    [readOnly],
  );

  const handleDeleteField = useCallback(
    (schemaName: string, fieldName: string) => {
      if (!readOnly) {
        callbacksRef.current.onDeleteField?.(schemaName, fieldName);
      }
    },
    [readOnly],
  );

  const handleFieldHover = useCallback(
    (
      schemaName: string,
      fieldName: string | null,
      field: FieldDefinition | null,
    ) => {
      callbacksRef.current.onFieldHover?.(schemaName, fieldName, field);
    },
    [],
  );

  // Update node data when hover state or readOnly changes
  useEffect(() => {
    setNodes((nds) =>
      nds.map((node) => ({
        ...node,
        data: {
          ...node.data,
          hoveredField,
          hoveredRelation,
          readOnly,
          onEditSchema: handleEditSchema,
          onAddField: handleAddField,
          onEditField: handleEditField,
          onDeleteField: handleDeleteField,
          onFieldHover: handleFieldHover,
        },
      })),
    );

    // Highlight edges based on hover (animation only)
    setEdges((eds) =>
      eds.map((edge) => {
        const isHovered =
          hoveredRelation &&
          edge.data?.sourceField === hoveredRelation.sourceField &&
          edge.source === hoveredRelation.source;

        return {
          ...edge,
          animated: isHovered as boolean | undefined,
        };
      }),
    );
  }, [
    hoveredField,
    hoveredRelation,
    readOnly,
    handleEditSchema,
    handleAddField,
    handleEditField,
    handleDeleteField,
    handleFieldHover,
    setNodes,
    setEdges,
  ]);

  // Handle node drag to update edge positions
  const handleNodesChange = useCallback(
    (changes: NodeChange[]) => {
      onNodesChange(changes);

      // After node movement, update edge handles
      const hasMoved = changes.some((c) => c.type === "position" && c.position);
      if (hasMoved) {
        setTimeout(() => {
          setNodes((currentNodes) => {
            setEdges((currentEdges) =>
              updateEdgesForMovedNode(
                currentNodes,
                currentEdges as Edge<RelationEdgeData>[],
              ),
            );
            return currentNodes;
          });
        }, 0);
      }
    },
    [onNodesChange, setNodes, setEdges],
  );

  // Initialize layout when schemas change (only schemas, not callbacks)
  useEffect(() => {
    if (schemas.length === 0) {
      setNodes([]);
      setEdges([]);
      return;
    }

    const { nodes: layoutedNodes, edges: layoutedEdges } =
      getLayoutedElements(schemas);

    // Add callbacks to node data
    const nodesWithCallbacks: Node<SchemaNodeData>[] = layoutedNodes.map(
      (node) => ({
        ...node,
        data: {
          ...node.data,
          schemas,
          hoveredField,
          hoveredRelation,
          readOnly,
          onEditSchema: handleEditSchema,
          onAddField: handleAddField,
          onEditField: handleEditField,
          onDeleteField: handleDeleteField,
          onFieldHover: handleFieldHover,
        },
      }),
    );

    setNodes(nodesWithCallbacks);
    setEdges(layoutedEdges);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schemas]);

  // Reset layout function
  const resetLayout = useCallback(() => {
    const { nodes: layoutedNodes, edges: layoutedEdges } =
      getLayoutedElements(schemas);

    const nodesWithCallbacks: Node<SchemaNodeData>[] = layoutedNodes.map(
      (node) => ({
        ...node,
        data: {
          ...node.data,
          schemas,
          hoveredField,
          hoveredRelation,
          readOnly,
          onEditSchema: handleEditSchema,
          onAddField: handleAddField,
          onEditField: handleEditField,
          onDeleteField: handleDeleteField,
          onFieldHover: handleFieldHover,
        },
      }),
    );

    setNodes(nodesWithCallbacks);
    setEdges(layoutedEdges);
  }, [
    schemas,
    hoveredField,
    hoveredRelation,
    readOnly,
    handleEditSchema,
    handleAddField,
    handleEditField,
    handleDeleteField,
    handleFieldHover,
    setNodes,
    setEdges,
  ]);

  return {
    nodes,
    edges,
    onNodesChange: handleNodesChange,
    onEdgesChange,
    resetLayout,
  };
}
