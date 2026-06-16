/* eslint-disable max-lines */
import { toPng, toSvg } from "html-to-image";
import {
  Download,
  RotateCcw,
  FileCode,
  Code2,
  Rocket,
  ImageIcon,
} from "lucide-react";
import { useCallback, useState, useEffect, useRef } from "react";
import ReactFlow, {
  Controls,
  Background,
  BackgroundVariant,
  useNodesState,
  useEdgesState,
  ConnectionMode,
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

import { getLayoutedElements, updateEdgesForMovedNode } from "../layout-utils";

import { APIPreviewModal } from "./api-preview-modal";
import { DeployModal } from "./deploy-modal";
import { FieldEditorModal } from "./field-editor-modal";
import { SchemaInfoModal } from "./schema-info-modal";
import { SchemaNode } from "./schema-node";

import type { Schema, SchemaField, SchemaFile } from "../schema";
import type React from "react";
import type { Edge, NodeChange, NodeTypes } from "reactflow";

interface ERDiagramPanelProps {
  schemas: SchemaFile[];
  onUpdateSchemas?: (schemas: SchemaFile[]) => void;
  onExport?: () => void;
}

const nodeTypes: NodeTypes = {
  schemaNode: SchemaNode,
};

const ERDiagramPanelInner: React.FC<ERDiagramPanelProps> = ({
  schemas,
  onUpdateSchemas,
  onExport,
}) => {
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  const [hoveredField, setHoveredField] = useState<string | null>(null);
  const [hoveredRelation, setHoveredRelation] = useState<{
    source: string;
    target: string;
    sourceField: string;
    targetField: string;
  } | null>(null);

  // Modal states
  const [editSchemaModal, setEditSchemaModal] = useState<{
    open: boolean;
    schema: Schema | null;
  }>({ open: false, schema: null });

  const [fieldModal, setFieldModal] = useState<{
    open: boolean;
    schemaName: string;
    field: SchemaField | null;
    mode: "add" | "edit";
  }>({ open: false, schemaName: "", field: null, mode: "add" });

  const [apiPreviewOpen, setApiPreviewOpen] = useState(false);
  const [deployModalOpen, setDeployModalOpen] = useState(false);

  // Update node data when hover state changes
  useEffect(() => {
    setNodes((nds) =>
      nds.map((node) => ({
        ...node,
        data: {
          ...node.data,
          hoveredField,
          hoveredRelation,
        },
      })),
    );

    // Highlight edges based on hover (animation only, no color change)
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
  }, [hoveredField, hoveredRelation]);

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
              updateEdgesForMovedNode(currentNodes, currentEdges, schemas),
            );
            return currentNodes;
          });
        }, 0);
      }
    },
    [onNodesChange, schemas],
  );

  const handleEditSchema = useCallback((schema: Schema) => {
    setEditSchemaModal({ open: true, schema });
  }, []);

  const handleAddField = useCallback((schemaName: string) => {
    setFieldModal({ open: true, schemaName, field: null, mode: "add" });
  }, []);

  const handleEditField = useCallback(
    (schemaName: string, field: SchemaField) => {
      setFieldModal({ open: true, schemaName, field, mode: "edit" });
    },
    [],
  );

  const handleDeleteField = useCallback(
    (schemaName: string, fieldName: string) => {
      // Find the field being deleted to check for back-reference
      const sourceSchema = schemas.find((f) => f.schema.name === schemaName);
      const fieldToDelete = sourceSchema?.schema.fields.find(
        (f) => f.name === fieldName,
      );

      let updatedSchemas = schemas.map((file) => {
        if (file.schema.name === schemaName) {
          return {
            ...file,
            schema: {
              ...file.schema,
              fields: file.schema.fields.filter((f) => f.name !== fieldName),
            },
          };
        }
        return file;
      });

      // If it's a relation field, also delete the back-reference in target schema
      if (fieldToDelete?.type === "relation" && fieldToDelete.relation) {
        const targetSchemaName = fieldToDelete.relation.schema;
        const targetFieldName = fieldToDelete.relation.field;

        updatedSchemas = updatedSchemas.map((file) => {
          if (file.schema.name === targetSchemaName) {
            return {
              ...file,
              schema: {
                ...file.schema,
                fields: file.schema.fields.filter(
                  (f) => f.name !== targetFieldName,
                ),
              },
            };
          }
          return file;
        });
      }

      onUpdateSchemas?.(updatedSchemas);
    },
    [schemas, onUpdateSchemas],
  );

  const handleFieldHover = useCallback(
    (
      schemaName: string,
      fieldName: string | null,
      field: SchemaField | null,
    ) => {
      if (fieldName && field && field.type === "relation" && field.relation) {
        setHoveredField(`${schemaName}.${fieldName}`);
        setHoveredRelation({
          source: schemaName,
          target: field.relation.schema,
          sourceField: fieldName,
          targetField: field.relation.field,
        });
      } else {
        setHoveredField(null);
        setHoveredRelation(null);
      }
    },
    [],
  );

  const handleEdgeMouseEnter = useCallback(
    (_: React.MouseEvent, edge: Edge) => {
      if (edge.data?.sourceField && edge.data?.targetField) {
        setHoveredRelation({
          source: edge.source,
          target: edge.target,
          sourceField: edge.data.sourceField,
          targetField: edge.data.targetField,
        });
      }
    },
    [],
  );

  const handleEdgeMouseLeave = useCallback(() => {
    setHoveredRelation(null);
  }, []);

  const handleSaveSchemaInfo = useCallback(
    (updates: { name: string; namespace: string; label_field: string }) => {
      const oldName = editSchemaModal.schema?.name;
      if (!oldName) return;

      const updatedSchemas = schemas.map((file) => {
        if (file.schema.name === oldName) {
          return {
            filename: `${updates.name}.json`,
            schema: {
              ...file.schema,
              name: updates.name,
              namespace: updates.namespace,
              label_field: updates.label_field,
            },
          };
        }
        // Update references to renamed schema
        if (updates.name !== oldName) {
          return {
            ...file,
            schema: {
              ...file.schema,
              fields: file.schema.fields.map((f) => {
                if (f.relation && f.relation.schema === oldName) {
                  return {
                    ...f,
                    relation: { ...f.relation, schema: updates.name },
                  };
                }
                return f;
              }),
            },
          };
        }
        return file;
      });

      onUpdateSchemas?.(updatedSchemas);
    },
    [schemas, editSchemaModal.schema, onUpdateSchemas],
  );

  const handleResetLayout = useCallback(() => {
    const { nodes: layoutedNodes, edges: layoutedEdges } =
      getLayoutedElements(schemas);

    const nodesWithCallbacks = layoutedNodes.map((node) => ({
      ...node,
      data: {
        ...node.data,
        schemas,
        hoveredField,
        hoveredRelation,
        onEditSchema: handleEditSchema,
        onAddField: handleAddField,
        onEditField: handleEditField,
        onDeleteField: handleDeleteField,
        onFieldHover: handleFieldHover,
      },
    }));

    setNodes(nodesWithCallbacks);
    setEdges(layoutedEdges);
  }, [schemas, hoveredField, hoveredRelation]);

  // Initialize layout when schemas change
  useEffect(() => {
    if (schemas.length === 0) {
      setNodes([]);
      setEdges([]);
      return;
    }

    const { nodes: layoutedNodes, edges: layoutedEdges } =
      getLayoutedElements(schemas);

    // Add callbacks to node data
    const nodesWithCallbacks = layoutedNodes.map((node) => ({
      ...node,
      data: {
        ...node.data,
        schemas,
        hoveredField,
        hoveredRelation,
        onEditSchema: handleEditSchema,
        onAddField: handleAddField,
        onEditField: handleEditField,
        onDeleteField: handleDeleteField,
        onFieldHover: handleFieldHover,
      },
    }));

    setNodes(nodesWithCallbacks);
    setEdges(layoutedEdges);
  }, [schemas]);

  // Helper to get inverse relation type
  const getInverseRelationType = (type: "o2o" | "o2m" | "m2o" | "m2m") => {
    switch (type) {
      case "o2o": {
        return "o2o";
      }
      case "o2m": {
        return "m2o";
      }
      case "m2o": {
        return "o2m";
      }
      case "m2m": {
        return "m2m";
      }
    }
  };

  const handleSaveField = useCallback(
    (field: SchemaField) => {
      const { schemaName, mode } = fieldModal;
      const oldField = fieldModal.field;

      let updatedSchemas = schemas.map((file) => {
        if (file.schema.name === schemaName) {
          const newFields = [...file.schema.fields];

          if (mode === "add") {
            newFields.push(field);
          } else {
            const index = newFields.findIndex((f) => f.name === oldField?.name);
            if (index !== -1) {
              newFields[index] = field;
            }
          }

          return {
            ...file,
            schema: {
              ...file.schema,
              fields: newFields,
            },
          };
        }
        return file;
      });

      // Handle back-reference management for relation fields
      if (field.type === "relation" && field.relation) {
        const targetSchemaName = field.relation.schema;
        const targetFieldName = field.relation.field;
        const inverseType = getInverseRelationType(field.relation.type);

        // Check if we're editing and the old field was also a relation (to different target)
        if (
          mode === "edit" &&
          oldField?.type === "relation" &&
          oldField.relation
        ) {
          const oldTargetSchema = oldField.relation.schema;
          const oldTargetField = oldField.relation.field;

          // If target changed, remove old back-reference
          if (
            oldTargetSchema !== targetSchemaName ||
            oldTargetField !== targetFieldName
          ) {
            updatedSchemas = updatedSchemas.map((file) => {
              if (file.schema.name === oldTargetSchema) {
                return {
                  ...file,
                  schema: {
                    ...file.schema,
                    fields: file.schema.fields.filter(
                      (f) => f.name !== oldTargetField,
                    ),
                  },
                };
              }
              return file;
            });
          }
        }

        // Create or update the back-reference in target schema
        const backRefField: SchemaField = {
          name: targetFieldName,
          label: schemaName,
          type: "relation",
          optional: true,
          relation: {
            type: inverseType,
            schema: schemaName,
            field: field.name,
            owner: !field.relation.owner,
          },
        };

        updatedSchemas = updatedSchemas.map((file) => {
          if (file.schema.name === targetSchemaName) {
            const existingFieldIndex = file.schema.fields.findIndex(
              (f) => f.name === targetFieldName,
            );
            const newFields = [...file.schema.fields];

            if (existingFieldIndex === -1) {
              // Add new back-reference
              newFields.push(backRefField);
            } else {
              // Update existing back-reference
              newFields[existingFieldIndex] = backRefField;
            }

            return {
              ...file,
              schema: {
                ...file.schema,
                fields: newFields,
              },
            };
          }
          return file;
        });
      } else if (
        mode === "edit" &&
        oldField?.type === "relation" &&
        oldField.relation
      ) {
        // Field was changed from relation to non-relation, remove old back-reference
        const oldTargetSchema = oldField.relation.schema;
        const oldTargetField = oldField.relation.field;

        updatedSchemas = updatedSchemas.map((file) => {
          if (file.schema.name === oldTargetSchema) {
            return {
              ...file,
              schema: {
                ...file.schema,
                fields: file.schema.fields.filter(
                  (f) => f.name !== oldTargetField,
                ),
              },
            };
          }
          return file;
        });
      }

      onUpdateSchemas?.(updatedSchemas);
    },
    [schemas, fieldModal, onUpdateSchemas],
  );

  const handleDeleteFieldFromModal = useCallback(() => {
    if (fieldModal.schemaName && fieldModal.field) {
      handleDeleteField(fieldModal.schemaName, fieldModal.field.name);
    }
  }, [fieldModal, handleDeleteField]);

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
      link.download = `er-diagram.${format}`;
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
            Describe your database schema in the chat panel to generate an ER
            diagram
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={reactFlowWrapper}
      className="relative flex-1"
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={handleNodesChange}
        onEdgesChange={onEdgesChange}
        onEdgeMouseEnter={handleEdgeMouseEnter}
        onEdgeMouseLeave={handleEdgeMouseLeave}
        nodeTypes={nodeTypes}
        connectionMode={ConnectionMode.Loose}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.1}
        maxZoom={2}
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
          <Button
            size="sm"
            onClick={() => setDeployModalOpen(true)}
            className="gap-2"
          >
            <Rocket className="h-4 w-4" />
            Deploy
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setApiPreviewOpen(true)}
            className="bg-background"
          >
            <Code2 className="mr-2 h-4 w-4" />
            Preview APIs
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleResetLayout}
            className="bg-background"
          >
            <RotateCcw className="mr-2 h-4 w-4" />
            Reset Layout
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={onExport}
            className="bg-background"
          >
            <Download className="mr-2 h-4 w-4" />
            Export JSON
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="bg-background"
              >
                <ImageIcon className="mr-2 h-4 w-4" />
                Export Image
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

      {/* Deploy Modal */}
      <DeployModal
        open={deployModalOpen}
        onOpenChange={setDeployModalOpen}
        schemas={schemas}
      />

      {/* API Preview Modal */}
      <APIPreviewModal
        open={apiPreviewOpen}
        onOpenChange={setApiPreviewOpen}
        schemas={schemas}
      />

      {/* Schema Info Modal */}
      <SchemaInfoModal
        open={editSchemaModal.open}
        onOpenChange={(open) =>
          setEditSchemaModal({ ...editSchemaModal, open })
        }
        schema={editSchemaModal.schema}
        onSave={handleSaveSchemaInfo}
      />

      {/* Field Editor Modal */}
      <FieldEditorModal
        open={fieldModal.open}
        onOpenChange={(open) => setFieldModal({ ...fieldModal, open })}
        field={fieldModal.field}
        schemaName={fieldModal.schemaName}
        availableSchemas={schemas}
        onSave={handleSaveField}
        onDelete={
          fieldModal.mode === "edit" ? handleDeleteFieldFromModal : undefined
        }
        mode={fieldModal.mode}
      />
    </div>
  );
};

// Wrap with ReactFlowProvider for hooks access
export const ERDiagramPanel: React.FC<ERDiagramPanelProps> = (props) => {
  return (
    <ReactFlowProvider>
      <ERDiagramPanelInner {...props} />
    </ReactFlowProvider>
  );
};
/* eslint-enable max-lines */
