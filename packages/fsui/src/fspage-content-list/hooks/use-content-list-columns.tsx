import { isRelationField, isUnsafeNumber } from "fastschema";
import { useFastSchema } from "fastschema/react";
import { useMemo } from "react";

import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  getGlobalLinkComponent,
  populateActiveListViewSettings,
} from "@/components/fsui/fscommon";
import { FileImage } from "@/components/fsui/fsmedia/file-image";
import { FsTableColumnHeader } from "@/components/fsui/fstable/column-header";
import { TimestampCell } from "@/components/fsui/fstable/timestamp-cell";

import { BooleanCell } from "../boolean-cell";
import { RelationBadges } from "../relation-badges";
import { ContentRowActions } from "../row-actions";
import { toPlainText } from "../utils";
import { UuidCell } from "../uuid-cell";

import type { ColumnDef } from "@tanstack/react-table";
import type {
  Entity,
  FastSchema,
  FieldDefinition,
  FsFile,
  Schema,
  SchemaDefinition,
} from "fastschema";
import type { ReactNode } from "react";

/** One value in one column of the table, so the server can sort by it. */
const isSortableField = (field: FieldDefinition) =>
  !["relation", "file", "json", "bytes"].includes(field.type) &&
  !field.multiple;

/** The size of `max-w-8` and `max-h-8`. */
const LIST_IMAGE = { width: 32, height: 32 };

interface ContentListColumnsOptions<T extends Entity> {
  schemaName: string;
  createEditLink?: (id: string | number) => string;
  createColumns?: (schema?: Schema) => ColumnDef<T>[];
  onDeleteRecord?: (record: T) => void;
}

const buildColumns = <T extends Entity>({
  schema,
  definition,
  relationInfo,
  Link,
  createEditLink,
  createColumns,
  onDeleteRecord,
}: Omit<ContentListColumnsOptions<T>, "schemaName"> & {
  schema: Schema;
  definition: SchemaDefinition;
  relationInfo: FastSchema["relationInfo"];
  Link: ReturnType<typeof getGlobalLinkComponent>;
}): ColumnDef<T>[] => {
  const activeListViewSettings = populateActiveListViewSettings(definition);

  if (createColumns) {
    return createColumns(schema).map((column) => {
      const name = (column as { accessorKey?: string }).accessorKey;
      const field = definition.fields.find((f) => f.name === name);
      // The server sorts, and it only knows the fields of the schema.
      return field && isSortableField(field)
        ? column
        : { ...column, enableSorting: false };
    });
  }

  const columns: ColumnDef<T>[] = [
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

  for (const colSetting of activeListViewSettings) {
    const fieldDef = definition.fields.find((f) => f.name === colSetting.field);
    if (!fieldDef || colSetting.invisible) {
      continue;
    }

    const isPrimary = [definition.primary_field, "id"].includes(fieldDef.name);
    const includeColumns = [
      definition.primary_field,
      "id",
      definition.label_field,
      "created_at",
      "updated_at",
    ];

    if (fieldDef.immutable && !includeColumns.includes(fieldDef.name)) {
      continue;
    }

    let cellRender: ColumnDef<T>["cell"] = (cell) => {
      const value = cell.getValue();
      const display =
        value !== null && typeof value === "object"
          ? JSON.stringify(value)
          : isUnsafeNumber(value) && !fieldDef.type.startsWith("float")
            ? `about ${value as number}`
            : value;
      return (
        <span className="inline-block max-w-full min-w-0 overflow-hidden text-ellipsis whitespace-nowrap">
          {toPlainText(display, fieldDef.type) as ReactNode}
        </span>
      );
    };
    if (
      ["id", definition.primary_field, definition.label_field].includes(
        fieldDef.name,
      )
    ) {
      cellRender = ({ row, getValue }) => {
        const id = row.original[definition.primary_field ?? "id"] as
          | string
          | number;
        const editLink = createEditLink
          ? createEditLink(id)
          : `/content/${definition.name}/edit?id=${id}`;
        return (
          <Link
            className="text-primary inline-block max-w-full min-w-0 overflow-hidden font-medium text-ellipsis whitespace-nowrap hover:underline"
            href={editLink}
            title={`Edit ${toPlainText(getValue(), fieldDef.type)}`}
          >
            {toPlainText(getValue(), fieldDef.type) as ReactNode}
          </Link>
        );
      };
    }

    // UUID primary keys: render compact monospace value + copy button instead of
    // CSS trailing-truncation, which hides the unique tail of time-ordered UUIDv7.
    const isUuidPrimary =
      fieldDef.type === "uuid" &&
      [definition.primary_field, "id"].includes(fieldDef.name);
    if (isUuidPrimary) {
      cellRender = ({ row, getValue }) => {
        const id = row.original[definition.primary_field ?? "id"] as
          | string
          | number;
        const editLink = createEditLink
          ? createEditLink(id)
          : `/content/${definition.name}/edit?id=${id}`;
        return (
          <UuidCell
            value={getValue<string>()}
            href={editLink}
          />
        );
      };
    }

    if (fieldDef.type === "bool") {
      cellRender = ({ getValue }) => (
        <BooleanCell value={!!getValue<boolean>()} />
      );
    }

    if (fieldDef.type === "time") {
      cellRender = ({ getValue }) => (
        <TimestampCell value={getValue<string>()} />
      );
    }

    if (fieldDef.type === "json") {
      cellRender = ({ getValue }) => {
        const value = getValue();
        if (value === null || value === undefined) {
          return "";
        }
        return (
          <code className="bg-muted inline-block max-w-full min-w-0 overflow-hidden rounded px-1.5 py-0.5 font-mono text-xs text-ellipsis whitespace-nowrap">
            {JSON.stringify(value)}
          </code>
        );
      };
    }

    if (isRelationField(fieldDef)) {
      const relInfo = relationInfo(fieldDef);
      cellRender = ({ getValue }) => {
        const relationValue = getValue<Record<string, unknown>>();
        const relationValues = Array.isArray(relationValue)
          ? relationValue
          : [relationValue];
        return (
          <RelationBadges
            // A thumbnail is narrow, a label can fill the cell on its own.
            limit={fieldDef.type === "file" ? 3 : 1}
            items={relationValues
              .map((rv) => {
                const val = rv?.[relInfo.labelCol];
                const relId = rv?.[relInfo.primaryCol];

                if (!val || !relId) {
                  return null;
                }

                if (fieldDef.type === "file") {
                  return rv?.["url"] ? (
                    <FileImage
                      key={val + relId}
                      file={rv as FsFile}
                      alt={val as string}
                      className="max-h-8 max-w-8 rounded"
                      box={LIST_IMAGE}
                      fit="contain"
                    />
                  ) : null;
                }

                return (
                  <Badge
                    key={val + relId}
                    variant="secondary"
                    className="inline-block max-w-full min-w-0 shrink overflow-hidden text-ellipsis whitespace-nowrap"
                    title={val as string}
                  >
                    {val as string}
                  </Badge>
                );
              })
              .filter(Boolean)}
          />
        );
      };
    }

    columns.push({
      enableSorting:
        isSortableField(fieldDef) &&
        (colSetting.sortable ||
          isPrimary ||
          ["created_at", "updated_at"].includes(fieldDef.name)),
      enableHiding: !isPrimary,
      enableResizing: true,
      accessorKey: fieldDef.name,
      // UUID columns are uniform width; a tight fixed size avoids wasted space.
      size: colSetting.max_width || (isUuidPrimary ? 140 : 150),
      header: ({ column }) => <FsTableColumnHeader column={column} />,
      cell: cellRender,
    });
  }

  if (onDeleteRecord) {
    columns.push({
      id: "actions",
      size: 60,
      enableSorting: false,
      enableHiding: false,
      enableResizing: false,
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => (
        <ContentRowActions onDelete={() => onDeleteRecord(row.original)} />
      ),
    });
  }

  return columns;
};

export const useContentListColumns = <T extends Entity>({
  schemaName,
  createEditLink,
  createColumns,
  onDeleteRecord,
}: ContentListColumnsOptions<T>): ColumnDef<T>[] => {
  const { fastschema } = useFastSchema();
  const Link = getGlobalLinkComponent();
  const definition = fastschema
    .schema(schemaName, { strict: true })
    ?.definition();

  // New columns draw every cell again, and an open row menu loses its button.
  return useMemo(() => {
    const schema = fastschema.schema(schemaName, { strict: true });
    if (!schema || !definition) return [];
    return buildColumns({
      schema,
      definition,
      relationInfo: (field) => fastschema.relationInfo(field),
      Link,
      createEditLink,
      createColumns,
      onDeleteRecord,
    });
  }, [
    fastschema,
    schemaName,
    definition,
    Link,
    createEditLink,
    createColumns,
    onDeleteRecord,
  ]);
};
