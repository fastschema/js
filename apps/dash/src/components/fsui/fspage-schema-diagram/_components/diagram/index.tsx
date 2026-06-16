// Main component export
export { DiagramPanel } from "./diagram-panel";

// Node component for custom usage
export { SchemaNode } from "./schema-node";

// Types
export type {
  DiagramCallbacks,
  DiagramPanelProps,
  HoveredRelation,
  LayoutedElements,
  NodePosition,
  RelationEdgeData,
  SchemaNodeData,
} from "./types";

// Constants and utilities
export {
  FIELD_TYPE_COLORS,
  getDisplayTypeName,
  getFieldTypeColor,
  getNodeHeight,
  getRelationColor,
  getRelationLabel,
  NODE_HEIGHT_BASE,
  NODE_WIDTH,
  RELATION_COLORS,
  RELATION_LABELS,
} from "./constants";

// Layout utilities
export {
  getFieldIndexInSchema,
  getLayoutedElements,
  updateEdgesForMovedNode,
} from "./layout-utils";

// Hooks
export { useDiagram } from "./hooks/use-diagram";
export { useHoverHighlight } from "./hooks/use-hover-highlight";
