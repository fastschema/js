import { KeyRound, Pencil } from "lucide-react";
import { Fragment, memo } from "react";
import { Handle, Position } from "reactflow";

import { getGlobalLinkComponent } from "@/components/fsui/fscommon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { getCardinality, getFieldTypeColor, NODE_WIDTH } from "./constants";
import { useEditLink } from "./diagram-link-context";
import { isSameRelation, useRelationHover } from "./hover-context";

import type { SchemaNodeData } from "./types";
import type { FieldDefinition } from "fastschema";
import type { NodeProps } from "reactflow";

const HANDLE_CLASS = "size-2! border-0! bg-transparent!";

const RelationHandles = ({ name }: { name: string }) => (
  <Fragment>
    {[Position.Left, Position.Right].map((position) => (
      <Fragment key={position}>
        <Handle
          type="source"
          position={position}
          id={`${name}-${position}`}
          isConnectable={false}
          className={HANDLE_CLASS}
        />
        <Handle
          type="target"
          position={position}
          id={`${name}-${position}`}
          isConnectable={false}
          className={HANDLE_CLASS}
        />
      </Fragment>
    ))}
  </Fragment>
);

const describeType = ({ type, relation, enums }: FieldDefinition): string => {
  if (relation) return `${getCardinality(relation)} ${relation.schema}`;
  if (type === "enum" && enums) return `enum (${enums.length})`;
  return type;
};

const FieldRow = ({
  schemaName,
  field,
}: {
  schemaName: string;
  field: FieldDefinition;
}) => {
  const hover = useRelationHover();
  const ends = field.relation && {
    source: schemaName,
    sourceField: field.name,
    target: field.relation.schema,
    targetField: field.relation.field ?? "",
  };
  const highlighted = !!ends && isSameRelation(hover.relation, ends);
  const type = describeType(field);

  return (
    <li
      data-field={field.name}
      data-highlighted={highlighted || undefined}
      className={cn(
        "relative flex h-7 items-center justify-between gap-3 px-3 text-xs",
        highlighted && "bg-accent",
      )}
      onMouseEnter={() => ends && hover.setRelation(ends)}
      onMouseLeave={() => hover.setRelation(null)}
    >
      {ends && <RelationHandles name={field.name} />}
      <span
        className="flex min-w-0 items-center gap-1 font-mono"
        title={`${field.name}${field.optional ? ", optional" : ""}${field.unique ? ", unique" : ""}`}
      >
        <span className="truncate">{field.name}</span>
        {field.optional && (
          <span
            aria-hidden="true"
            className="text-muted-foreground"
          >
            ?
          </span>
        )}
        {field.unique && (
          <KeyRound
            aria-label="unique"
            className="text-muted-foreground size-3 shrink-0"
          />
        )}
      </span>
      <span
        className={cn(
          "max-w-1/2 shrink-0 truncate",
          getFieldTypeColor(field.type),
        )}
        title={ends ? `${ends.target}.${ends.targetField}, ${type}` : undefined}
      >
        {type}
      </span>
    </li>
  );
};

export const SchemaNode = memo(
  ({ data: { schema }, selected }: NodeProps<SchemaNodeData>) => {
    const Link = getGlobalLinkComponent();
    const createEditLink = useEditLink();

    return (
      <div
        style={{ width: NODE_WIDTH }}
        className={cn(
          "bg-card text-card-foreground overflow-hidden rounded-md border shadow-xs",
          selected && "ring-ring ring-2",
        )}
      >
        <div className="bg-muted flex h-9 items-center gap-2 border-b pr-1 pl-3">
          <span
            className="min-w-0 truncate font-mono text-sm font-medium"
            title={schema.name}
          >
            {schema.name}
          </span>
          {schema.is_system_schema && (
            <Badge
              variant="outline"
              className="px-1.5 text-[10px]"
            >
              System
            </Badge>
          )}
          <Button
            asChild
            variant="ghost"
            size="icon-sm"
            // Without "nodrag" a click could move the node.
            className="nodrag ml-auto size-7"
          >
            <Link
              href={createEditLink(schema.name)}
              aria-label={`Edit schema ${schema.name}`}
              title={`Edit schema ${schema.name}`}
            >
              <Pencil className="size-3.5" />
            </Link>
          </Button>
        </div>
        <ul className="py-1">
          {schema.fields.map((field) => (
            <FieldRow
              key={field.name}
              schemaName={schema.name}
              field={field}
            />
          ))}
        </ul>
      </div>
    );
  },
);

SchemaNode.displayName = "SchemaNode";
