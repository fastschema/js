import { Link } from "@tanstack/react-router";
import { Fragment } from "react";

import { slugToTitle } from "@/components/fsui/fscommon";
import { FsTableColumnHeader } from "@/components/fsui/fstable/column-header";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import { DeleteSchema } from "./delete-schema";

import type { ColumnDef } from "@tanstack/react-table";
import type { FieldDefinition, SchemaDefinition } from "fastschema";

export const useSchemaColumns = ({ onDeleted }: { onDeleted: () => void }) => {
  const columns: ColumnDef<SchemaDefinition>[] = [
    {
      id: "select",
      size: 80,
      enableSorting: false,
      enableHiding: false,
      enableResizing: false,
      header: ({ table }) => (
        <div className="px-5">
          <Checkbox
            checked={
              table.getIsAllPageRowsSelected() ||
              (table.getIsSomePageRowsSelected() && "indeterminate")
            }
            onCheckedChange={(value) =>
              table.toggleAllPageRowsSelected(!!value)
            }
            aria-label="Select all"
            className="translate-y-[2px] cursor-pointer"
          />
        </div>
      ),
      cell: ({ row }) => (
        <div className="px-5">
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={(value) => row.toggleSelected(!!value)}
            aria-label="Select row"
            className="translate-y-[2px] cursor-pointer"
          />
        </div>
      ),
    },
    {
      accessorKey: "name",
      size: 200,
      enableSorting: true,
      enableHiding: true,
      enableResizing: true,
      header: ({ column }) => <FsTableColumnHeader column={column} />,
      cell: ({ row }) => {
        const schemaName = row.getValue<string>("name");
        return (
          <Link
            className="text-primary font-medium hover:underline"
            to={`/schemas/edit`}
            search={{ schema: row.original.name }}
            title={`Edit schema ${row.original.name}`}
          >
            {slugToTitle(schemaName)}
          </Link>
        );
      },
    },
    {
      accessorKey: "namespace",
      size: 220,
      enableSorting: true,
      enableHiding: true,
      enableResizing: true,
      header: ({ column }) => <FsTableColumnHeader column={column} />,
      cell: ({ row }) => <div>{row.getValue("namespace")}</div>,
    },
    {
      accessorKey: "label_field",
      size: 180,
      enableSorting: true,
      enableHiding: false,
      header: ({ column }) => <FsTableColumnHeader column={column} />,
      cell: ({ row }) => <div>{row.getValue("label_field")}</div>,
    },
    {
      accessorKey: "is_system_schema",
      size: 120,
      enableSorting: true,
      enableHiding: false,
      header: ({ column }) => (
        <FsTableColumnHeader
          column={column}
          title={
            <Tooltip>
              <TooltipTrigger asChild>
                <span>System</span>
              </TooltipTrigger>
              <TooltipContent>
                <p>Indicates if this schema is a system schema.</p>
              </TooltipContent>
            </Tooltip>
          }
        />
      ),
      cell: ({ row }) =>
        row.getValue<boolean>("is_system_schema") ? (
          <Badge>Yes</Badge>
        ) : (
          <Badge variant="secondary">No</Badge>
        ),
    },
    {
      accessorKey: "fields",
      size: 120,
      enableSorting: true,
      enableHiding: false,
      enableResizing: false,
      header: ({ column }) => <FsTableColumnHeader column={column} />,
      cell: ({ row }) => {
        return <div>{row.getValue<FieldDefinition[]>("fields")?.length}</div>;
      },
    },
    {
      accessorKey: "actions",
      size: 180,
      enableSorting: false,
      enableHiding: false,
      enableResizing: false,
      header: () => <div className="block w-full pr-4">Actions</div>,
      cell: ({ row }) => (
        <div className="flex h-5 items-center space-x-4 pr-4 text-sm font-medium">
          <Link
            className="text-primary hover:underline"
            to={"/schemas/edit"}
            search={{ schema: row.original.name }}
            title={`Edit schema ${row.original.name}`}
          >
            Edit
          </Link>
          {!row.original.is_system_schema && (
            <Fragment>
              <Separator orientation="vertical" />
              <DeleteSchema
                schema={row.original}
                onDeleted={onDeleted}
              />
            </Fragment>
          )}
        </div>
      ),
    },
  ];
  return columns;
};
