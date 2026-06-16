import { toPng, toSvg } from "html-to-image";
import { Download, FileCode, ImageIcon, Plus, RotateCcw } from "lucide-react";
import { useCallback, useRef } from "react";
import ReactFlow, {
  Background,
  BackgroundVariant,
  ConnectionMode,
  Controls,
  Panel,
  ReactFlowProvider,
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
import { cn } from "@/components/ui/utils";

import { useDiagram } from "./hooks/use-diagram";
import { useHoverHighlight } from "./hooks/use-hover-highlight";
import { SchemaNode } from "./schema-node";

import type { DiagramPanelProps } from "./types";
import type React from "react";
import type { NodeTypes } from "reactflow";

const nodeTypes: NodeTypes = {
  schemaNode: SchemaNode,
};

/**
 * Empty state component when no schemas are provided
 */
function EmptyState() {
  return (
    <div className="bg-muted/30 flex flex-1 items-center justify-center">
      <div className="text-muted-foreground text-center">
        <div className="bg-muted mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full">
          <svg
            className="h-8 w-8"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4"
            />
          </svg>
        </div>
        <h3 className="mb-1 font-medium">No Schema Yet</h3>
        <p className="max-w-[250px] text-sm">
          Add schemas to visualize your data model as an ER diagram
        </p>
      </div>
    </div>
  );
}

/**
 * Inner diagram panel component (requires ReactFlowProvider)
 */
const DiagramPanelInner: React.FC<DiagramPanelProps> = ({
  schemas,
  readOnly = false,
  className,
  onSchemaAdd,
  onEditSchema,
  onAddField,
  onEditField,
  onDeleteField,
}) => {
  const reactFlowWrapper = useRef<HTMLDivElement>(null);

  const {
    hoveredField,
    hoveredRelation,
    handleFieldHover,
    handleEdgeMouseEnter,
    handleEdgeMouseLeave,
  } = useHoverHighlight();

  const { nodes, edges, onNodesChange, onEdgesChange, resetLayout } =
    useDiagram({
      schemas,
      readOnly,
      hoveredField,
      hoveredRelation,
      onEditSchema,
      onAddField,
      onEditField,
      onDeleteField,
      onFieldHover: handleFieldHover,
    });

  const handleExportImage = useCallback(async (format: "png" | "svg") => {
    const element = document.querySelector(".react-flow") as HTMLElement;
    if (!element) {
      toast.error("Could not find diagram to export");
      return;
    }

    try {
      const dataUrl =
        format === "png"
          ? await toPng(element, {
              backgroundColor: "var(--background)",
              quality: 1,
              pixelRatio: 2,
            })
          : await toSvg(element, {
              backgroundColor: "var(--background)",
            });

      const link = document.createElement("a");
      link.download = `schema-diagram.${format}`;
      link.href = dataUrl;
      link.click();
      toast.success(`Diagram exported as ${format.toUpperCase()}`);
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("Export failed:", error);
      toast.error("Failed to export diagram");
    }
  }, []);

  if (schemas.length === 0) {
    return <EmptyState />;
  }

  return (
    <div
      ref={reactFlowWrapper}
      className={cn("relative flex-1", className)}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onEdgeMouseEnter={handleEdgeMouseEnter}
        onEdgeMouseLeave={handleEdgeMouseLeave}
        nodeTypes={nodeTypes}
        connectionMode={ConnectionMode.Loose}
        fitView
        fitViewOptions={{ padding: 0.2, minZoom: 0.4 }}
        minZoom={0.1}
        maxZoom={5}
        defaultEdgeOptions={{
          type: "smoothstep",
          style: { stroke: "hsl(var(--relation-line))" },
        }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={1}
          color="hsl(var(--border))"
        />
        <Controls showInteractive={false} />

        <Panel
          position="top-right"
          className="flex gap-2"
        >
          {!readOnly && onSchemaAdd && (
            <Button
              variant="default"
              size="sm"
              onClick={onSchemaAdd}
              className="bg-primary"
            >
              <Plus className="mr-2 h-4 w-4" />
              Create Schema
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={resetLayout}
            className="bg-background"
          >
            <RotateCcw className="mr-2 h-4 w-4" />
            Reset Layout
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="bg-background"
              >
                <Download className="mr-2 h-4 w-4" />
                Export
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => handleExportImage("png")}>
                <ImageIcon className="mr-2 h-4 w-4" />
                Export as PNG
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleExportImage("svg")}>
                <FileCode className="mr-2 h-4 w-4" />
                Export as SVG
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </Panel>
      </ReactFlow>
    </div>
  );
};

/**
 * Schema Diagram Panel component
 *
 * Displays an ER diagram visualization of schema definitions using ReactFlow.
 * Supports interactive editing of schemas and fields when not in read-only mode.
 *
 * @example
 * ```tsx
 * <DiagramPanel
 *   schemas={schemas}
 *   onSchemaEdit={(schema) => console.log('Edit schema', schema)}
 *   onFieldAdd={(schemaName) => console.log('Add field to', schemaName)}
 * />
 * ```
 */
export const DiagramPanel: React.FC<DiagramPanelProps> = (props) => {
  return (
    <ReactFlowProvider>
      <DiagramPanelInner {...props} />
    </ReactFlowProvider>
  );
};
