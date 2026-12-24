import type { FieldRelation, SchemaDefinition } from "fastschema";
import type { ReactNode } from "react";
import type { Edge, Node } from "reactflow";

/** The two ends of a relation. */
export interface RelationEnds {
  source: string;
  target: string;
  sourceField: string;
  targetField: string;
}

export interface SchemaNodeData {
  schema: SchemaDefinition;
}

export interface RelationEdgeData {
  sourceField: string;
  targetField: string;
  relationType: FieldRelation["type"];
}

export interface LayoutedElements {
  nodes: Node<SchemaNodeData>[];
  edges: Edge<RelationEdgeData>[];
}

export interface DiagramPanelProps {
  schemas: SchemaDefinition[];
  createEditLink: (schemaName: string) => string;
  /** More buttons in the corner of the diagram. */
  actions?: ReactNode;
  className?: string;
}
