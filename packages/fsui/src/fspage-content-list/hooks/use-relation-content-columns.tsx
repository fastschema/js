import { useFastSchema } from "fastschema/react";

import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { getGlobalLinkComponent } from "@/components/fsui/fscommon";
import { FsTableColumnHeader } from "@/components/fsui/fstable/column-header";

import type { ColumnDef } from "@tanstack/react-table";
import type { Entity } from "fastschema";

export const useRelationContentColumns = ({
  schemaName,
}: {
  schemaName: string;
}) => {
  const { fastschema } = useFastSchema();
  const schema = fastschema.schema(schemaName, { strict: true });
  if (!schema) {
    return { tableColumns: [], dbColumns: [] };
  }

  const Link = getGlobalLinkComponent();
  const definition = schema.definition();
  const primaryField = definition.primary_field || "id";
  const labelField = definition.label_field;
  const tableColumns: ColumnDef<Entity>[] = [
    {
      id: "select",
      size: 50,
      enableSorting: false,
      enableHiding: false,
      enableResizing: false,
      header: ({ table }) => (
        <div className="px-2">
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
      cell: ({ row }) => {
        return (
          <div className="px-2">
            <Checkbox
              checked={row.getIsSelected()}
              onCheckedChange={(value) => row.toggleSelected(!!value)}
              aria-label="Select row"
              className="translate-y-[2px] cursor-pointer"
            />
          </div>
        );
      },
    },
  ];

  if (primaryField) {
    tableColumns.push({
      enableSorting: false,
      enableHiding: false,
      enableResizing: false,
      accessorKey: primaryField,
      size: 60,
      header: ({ column }) => <FsTableColumnHeader column={column} />,
      cell: ({ row, getValue }) => {
        const id = row.original[definition.primary_field ?? "id"];
        return (
          <Link
            className="flex overflow-hidden"
            href={`/schemas/content/edit/${definition.name}?id=${id}`}
            title={row.original[primaryField] as string}
            target="_blank"
          >
            <Badge
              variant="outline"
              className="inline-block max-w-full overflow-hidden text-ellipsis whitespace-nowrap"
            >
              {getValue<string>()}
            </Badge>
          </Link>
        );
      },
    });
  }

  if (labelField) {
    tableColumns.push({
      enableSorting: false,
      enableHiding: true,
      enableResizing: false,
      accessorKey: labelField,
      size: 230,
      header: ({ column }) => <FsTableColumnHeader column={column} />,
      cell: ({ row, getValue }) => {
        const id = row.original[definition.primary_field ?? "id"];
        return (
          <Link
            className="text-primary inline-block max-w-full overflow-hidden font-medium text-ellipsis whitespace-nowrap hover:underline"
            href={`/schemas/content/edit/${definition.name}?id=${id}`}
            title={row.original[primaryField] as string}
            target="_blank"
          >
            {getValue<string>()}
          </Link>
        );
      },
    });
  }

  return {
    tableColumns,
    dbColumns: [primaryField, labelField || primaryField],
  };
};
