import { Download, RotateCcw } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import ReactFlow, {
  Background,
  BackgroundVariant,
  ConnectionMode,
  Controls,
  ReactFlowProvider,
  useNodesInitialized,
  useReactFlow,
} from "reactflow";
import "reactflow/dist/style.css";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

import { EditLinkContext } from "./diagram-link-context";
import { exportDiagram } from "./export-image";
import { getRelationEnds, useDiagram } from "./hooks/use-diagram";
import { RelationHoverContext } from "./hover-context";
import { SchemaNode } from "./schema-node";
import { SelfRelationEdge } from "./self-relation-edge";

import type { DiagramPanelProps, RelationEnds, SchemaNodeData } from "./types";
import type { FocusEvent } from "react";
import type { EdgeTypes, Node, NodeTypes } from "reactflow";

const nodeTypes: NodeTypes = { schemaNode: SchemaNode };
const edgeTypes: EdgeTypes = { selfRelation: SelfRelationEdge };
const FIT_VIEW = { padding: 0.08, maxZoom: 1 };
const READABLE_ZOOM = 0.25;

// The library has fixed light colors for the controls.
const CONTROLS_CLASS =
  "flex overflow-hidden rounded-md border shadow-xs! [&>button]:bg-background! [&>button]:border-0! [&>button]:text-foreground! [&>button:hover]:bg-accent! [&>button]:size-8! [&_svg]:fill-current!";

const DiagramPanelInner = ({
  schemas,
  className,
  actions,
}: DiagramPanelProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [relation, setRelation] = useState<RelationEnds | null>(null);
  const hover = useMemo(() => ({ relation, setRelation }), [relation]);
  const { nodes, edges, onNodesChange, resetLayout } = useDiagram(
    schemas,
    relation,
  );
  const { fitView, getNodes, getZoom } = useReactFlow();
  const isReady = useNodesInitialized();
  const shownIds = nodes.map(({ id }) => id).join(",");

  useEffect(() => {
    if (!isReady) return;
    fitView(FIT_VIEW);
    if (getZoom() >= READABLE_ZOOM) return;
    // On a phone the complete diagram is too small to read. Start with the
    // schema that has the most relations.
    const relations = ({ data }: Node<SchemaNodeData>) =>
      data.schema.fields.filter((field) => field.relation).length;
    const [first] = getNodes().sort((a, b) => relations(b) - relations(a));
    fitView({ ...FIT_VIEW, nodes: [first] });
  }, [fitView, getNodes, getZoom, isReady, shownIds]);

  const handleReset = () => {
    resetLayout();
    // The nodes get their positions with the next frame.
    requestAnimationFrame(() => fitView({ ...FIT_VIEW, duration: 200 }));
  };

  const handleExport = async (format: "png" | "svg") => {
    const container = containerRef.current;
    if (!container) return;
    try {
      const link = document.createElement("a");
      link.href = await exportDiagram(container, getNodes(), format);
      link.download = `schema-diagram.${format}`;
      link.click();
    } catch {
      toast.error("The diagram could not be exported");
    }
  };

  // The browser scrolls to a focused element, but the diagram moves with a
  // transform. Undo the scroll and move the diagram instead.
  const handleFocus = ({ target }: FocusEvent<HTMLElement>) => {
    const id = target.closest(".react-flow__node")?.getAttribute("data-id");
    const pane = containerRef.current?.querySelector(".react-flow");
    if (!id || !pane || !target.matches(":focus-visible")) return;
    const wasScrolled = pane.scrollLeft !== 0 || pane.scrollTop !== 0;
    pane.scrollTo(0, 0);
    const inner = target.getBoundingClientRect();
    const outer = pane.getBoundingClientRect();
    const isVisible =
      inner.left >= outer.left &&
      inner.right <= outer.right &&
      inner.top >= outer.top &&
      inner.bottom <= outer.bottom;
    if (wasScrolled || !isVisible) {
      fitView({ ...FIT_VIEW, nodes: [{ id }], duration: 200 });
    }
  };

  return (
    <RelationHoverContext.Provider value={hover}>
      <div className={cn("flex flex-col gap-3", className)}>
        <div className="flex flex-wrap justify-end gap-2">
          {actions}
          <Button
            variant="outline"
            size="sm"
            className="bg-background"
            onClick={handleReset}
          >
            <RotateCcw />
            Reset layout
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
              >
                <Download />
                Export
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => handleExport("png")}>
                Export as PNG
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => handleExport("svg")}>
                Export as SVG
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div
          ref={containerRef}
          role="region"
          aria-label="Schema diagram"
          className="min-h-0 flex-1 overflow-hidden rounded-md border [&_[class*=attribution]]:bg-transparent!"
          onFocus={handleFocus}
        >
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgeMouseEnter={(_, edge) => setRelation(getRelationEnds(edge))}
            onEdgeMouseLeave={() => setRelation(null)}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            connectionMode={ConnectionMode.Loose}
            // Nothing can be added or deleted here.
            nodesConnectable={false}
            edgesFocusable={false}
            deleteKeyCode={null}
            minZoom={0.1}
            maxZoom={2}
          >
            <Background
              variant={BackgroundVariant.Dots}
              gap={20}
              size={1}
              color="var(--relation-line)"
              className="opacity-40"
            />
            <Controls
              showInteractive={false}
              fitViewOptions={FIT_VIEW}
              className={CONTROLS_CLASS}
            />
          </ReactFlow>
        </div>
      </div>
    </RelationHoverContext.Provider>
  );
};

/** Schemas and their relations as an entity relationship diagram, read-only. */
export const DiagramPanel = (props: DiagramPanelProps) => {
  if (props.schemas.length === 0) {
    return (
      <div className="text-muted-foreground rounded-md border border-dashed p-10 text-center text-sm">
        <p className="text-foreground mb-1 font-medium">No schemas</p>
        <p>Create a schema to see it here.</p>
      </div>
    );
  }
  return (
    <EditLinkContext.Provider value={props.createEditLink}>
      <ReactFlowProvider>
        <DiagramPanelInner
          {...props}
          // As high as the window allows below the page header.
          className={cn("h-[calc(100svh-12rem)] min-h-96", props.className)}
        />
      </ReactFlowProvider>
    </EditLinkContext.Provider>
  );
};
