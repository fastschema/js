import { GripVertical, Plus, Settings, Trash2 } from "lucide-react";
import { Fragment, memo } from "react";
import { Handle, Position } from "reactflow";

import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/utils";

import {
  getDisplayTypeName,
  getFieldTypeColor,
  getRelationLabel,
} from "./constants";

import type { SchemaNodeData } from "./types";
import type { FieldDefinition } from "fastschema";
import type React from "react";
import type { NodeProps } from "reactflow";

/**
 * Check if a field is highlighted based on the current hover state
 */
function isFieldHighlighted(
  field: FieldDefinition,
  schemaName: string,
  hoveredRelation: SchemaNodeData["hoveredRelation"],
): boolean {
  if (!hoveredRelation) return false;

  // Check if this field is part of the hovered relation
  if (
    hoveredRelation.source === schemaName &&
    hoveredRelation.sourceField === field.name
  ) {
    return true;
  }
  if (
    hoveredRelation.target === schemaName &&
    hoveredRelation.targetField === field.name
  ) {
    return true;
  }
  return false;
}

export const SchemaNode: React.FC<NodeProps<SchemaNodeData>> = memo(
  ({ data, selected }) => {
    const {
      schema,
      hoveredRelation,
      readOnly,
      onEditSchema,
      onAddField,
      onEditField,
      onDeleteField,
      onFieldHover,
    } = data;

    const handleFieldMouseEnter = (field: FieldDefinition) => {
      onFieldHover?.(schema.name, field.name, field);
    };

    const handleFieldMouseLeave = () => {
      onFieldHover?.(schema.name, null, null);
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
          {!readOnly && onEditSchema && (
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 opacity-0 transition-opacity group-hover:opacity-100"
              onClick={(e) => {
                e.stopPropagation();
                onEditSchema(schema);
              }}
            >
              <Settings className="h-3 w-3" />
            </Button>
          )}
        </div>

        {/* Fields */}
        <div className="py-1">
          {schema.fields.map((field: FieldDefinition) => {
            const highlighted = isFieldHighlighted(
              field,
              schema.name,
              hoveredRelation,
            );

            return (
              // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
              <div
                key={field.name}
                className={cn(
                  "schema-node-field group relative",
                  highlighted && "bg-info/10",
                  !readOnly && !field.is_system_field && "cursor-pointer",
                  field.is_system_field && "opacity-60",
                )}
                onMouseEnter={() => handleFieldMouseEnter(field)}
                onMouseLeave={handleFieldMouseLeave}
                onClick={() =>
                  !readOnly &&
                  !field.is_system_field &&
                  onEditField?.(schema.name, field)
                }
              >
                {/* Left handles for relations */}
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
                  {field.unique && (
                    <span
                      className="text-[10px] text-amber-500"
                      title="Unique"
                    >
                      ⚡
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <span
                    className={cn(
                      "schema-node-field-type",
                      getFieldTypeColor(field.type),
                    )}
                  >
                    {field.type === "relation" && field.relation ? (
                      <span className="flex items-center gap-1">
                        <span className="text-[10px] font-bold">
                          {getRelationLabel(field.relation.type)}
                        </span>
                        <span>{field.relation.schema}</span>
                      </span>
                    ) : field.type === "enum" && field.enums ? (
                      <span className="flex items-center gap-1">
                        <span>enum</span>
                        <span className="text-muted-foreground text-[10px]">
                          ({field.enums.length})
                        </span>
                      </span>
                    ) : (
                      getDisplayTypeName(field.type)
                    )}
                  </span>

                  {!readOnly && !field.is_system_field && onDeleteField && (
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
                  )}
                </div>

                {/* Right handles for relations */}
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
        {!readOnly && onAddField && (
          <div className="border-schema-border border-t px-2 py-1.5">
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-foreground h-7 w-full text-xs"
              onClick={(e) => {
                e.stopPropagation();
                onAddField(schema.name);
              }}
            >
              <Plus className="mr-1 h-3 w-3" />
              Add Field
            </Button>
          </div>
        )}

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
