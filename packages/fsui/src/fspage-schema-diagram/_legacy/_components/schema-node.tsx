/* eslint-disable jsx-a11y/no-static-element-interactions */
/* eslint-disable jsx-a11y/click-events-have-key-events */
import { Plus, Settings, Trash2, GripVertical } from "lucide-react";
import { Fragment, memo } from "react";
import { Handle, Position } from "reactflow";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import type { Schema, SchemaField, SchemaFile } from "../schema";
import type React from "react";
import type { NodeProps } from "reactflow";

interface SchemaNodeData {
  schema: Schema;
  schemas: SchemaFile[];
  hoveredField: string | null;
  hoveredRelation: {
    source: string;
    target: string;
    sourceField: string;
    targetField: string;
  } | null;
  onEditSchema: (schema: Schema) => void;
  onAddField: (schemaName: string) => void;
  onEditField: (schemaName: string, field: SchemaField) => void;
  onDeleteField: (schemaName: string, fieldName: string) => void;
  onFieldHover: (
    schemaName: string,
    fieldName: string | null,
    field: SchemaField | null,
  ) => void;
}

const getTypeColor = (type: string) => {
  switch (type) {
    case "string": {
      return "text-emerald-600";
    }
    case "text": {
      return "text-emerald-600";
    }
    case "number": {
      return "text-blue-600";
    }
    case "boolean": {
      return "text-amber-600";
    }
    case "datetime":
    case "date": {
      return "text-purple-600";
    }
    case "json": {
      return "text-orange-600";
    }
    case "relation": {
      return "text-info";
    }
    default: {
      return "text-muted-foreground";
    }
  }
};

const getRelationLabel = (type: string) => {
  switch (type) {
    case "o2o": {
      return "1:1";
    }
    case "o2m": {
      return "1:n";
    }
    case "m2o": {
      return "n:1";
    }
    case "m2m": {
      return "n:n";
    }
    default: {
      return type;
    }
  }
};

export const SchemaNode: React.FC<NodeProps<SchemaNodeData>> = memo(
  ({ data, selected }) => {
    const {
      schema,
      hoveredRelation,
      onEditSchema,
      onAddField,
      onEditField,
      onDeleteField,
      onFieldHover,
    } = data;

    const isHighlighted = (field: SchemaField) => {
      if (!hoveredRelation) return false;

      // Check if this field is part of the hovered relation
      if (
        hoveredRelation.source === schema.name &&
        hoveredRelation.sourceField === field.name
      ) {
        return true;
      }
      if (
        hoveredRelation.target === schema.name &&
        hoveredRelation.targetField === field.name
      ) {
        return true;
      }
      return false;
    };

    const handleFieldMouseEnter = (field: SchemaField) => {
      onFieldHover(schema.name, field.name, field);
    };

    const handleFieldMouseLeave = () => {
      onFieldHover(schema.name, null, null);
    };

    return (
      <div
        className={cn(
          "schema-node transition-shadow duration-200",
          selected && "ring-info ring-2 ring-offset-2",
        )}
      >
        {/* Header */}
        <div className="schema-node-header group">
          <div className="flex items-center gap-2">
            <GripVertical className="text-muted-foreground h-3 w-3 opacity-50" />
            <span className="font-mono">{schema.name}</span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 opacity-0 transition-opacity group-hover:opacity-100"
            onClick={() => onEditSchema(schema)}
          >
            <Settings className="h-3 w-3" />
          </Button>
        </div>

        {/* Fields */}
        <div className="py-1">
          {schema.fields.map((field) => {
            const highlighted = isHighlighted(field);

            return (
              <div
                key={field.name}
                className={cn(
                  "schema-node-field group relative",
                  highlighted && "bg-info/10",
                )}
                onMouseEnter={() => handleFieldMouseEnter(field)}
                onMouseLeave={handleFieldMouseLeave}
                onClick={() => onEditField(schema.name, field)}
              >
                {/* Left handles for relations - both source and target */}
                {field.type === "relation" && (
                  <Fragment>
                    <Handle
                      type="source"
                      position={Position.Left}
                      id={`${field.name}-left`}
                      className="!bg-info !border-background !h-2 !w-2 !border-2"
                      style={{ top: "50%" }}
                    />
                    <Handle
                      type="target"
                      position={Position.Left}
                      id={`${field.name}-left`}
                      className="!bg-info !border-background !h-2 !w-2 !border-2"
                      style={{ top: "50%" }}
                    />
                  </Fragment>
                )}

                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <span
                    className={cn(
                      "schema-node-field-name truncate",
                      highlighted && "text-info font-semibold",
                    )}
                  >
                    {field.name}
                  </span>
                  {field.optional && (
                    <span className="text-muted-foreground/60 text-[10px]">
                      ?
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <span
                    className={cn(
                      "schema-node-field-type",
                      getTypeColor(field.type),
                    )}
                  >
                    {field.type === "relation" && field.relation ? (
                      <span className="flex items-center gap-1">
                        <span className="text-[10px] font-bold">
                          {getRelationLabel(field.relation.type)}
                        </span>
                        <span>{field.relation.schema}</span>
                      </span>
                    ) : (
                      field.type
                    )}
                  </span>

                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-destructive hover:text-destructive h-5 w-5 opacity-0 transition-opacity group-hover:opacity-100"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteField(schema.name, field.name);
                    }}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>

                {/* Right handles for relations - both source and target */}
                {field.type === "relation" && (
                  <Fragment>
                    <Handle
                      type="source"
                      position={Position.Right}
                      id={`${field.name}-right`}
                      className="!bg-info !border-background !h-2 !w-2 !border-2"
                      style={{ top: "50%" }}
                    />
                    <Handle
                      type="target"
                      position={Position.Right}
                      id={`${field.name}-right`}
                      className="!bg-info !border-background !h-2 !w-2 !border-2"
                      style={{ top: "50%" }}
                    />
                  </Fragment>
                )}
              </div>
            );
          })}
        </div>

        {/* Add field button */}
        <div className="border-schema-border border-t px-2 py-1.5">
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground hover:text-foreground h-7 w-full text-xs"
            onClick={() => onAddField(schema.name)}
          >
            <Plus className="mr-1 h-3 w-3" />
            Add Field
          </Button>
        </div>

        {/* General handles for node connections */}
        <Handle
          type="target"
          position={Position.Left}
          id="left"
          className="!bg-schema-border !border-background !-left-1.5 !h-3 !w-3 !border-2 opacity-0"
        />
        <Handle
          type="source"
          position={Position.Right}
          id="right"
          className="!bg-schema-border !border-background !-right-1.5 !h-3 !w-3 !border-2 opacity-0"
        />
      </div>
    );
  },
);

SchemaNode.displayName = "SchemaNode";
/* eslint-enable jsx-a11y/no-static-element-interactions */
/* eslint-enable jsx-a11y/click-events-have-key-events */
