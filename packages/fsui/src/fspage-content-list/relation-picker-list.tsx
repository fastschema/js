import { flexRender } from "@tanstack/react-table";
import {
  isNumericFieldType,
  type Entity,
  type Filter,
  type PKFieldType,
  type PKType,
} from "fastschema";
import { useContentList, useFastSchema } from "fastschema/react";
import { forwardRef, useImperativeHandle, useRef, useState } from "react";

import { cn } from "@/lib/utils";
import { AlertError, Loading } from "@/components/fsui/fscommon";
import { FsFilter } from "@/components/fsui/fsfilter";
import { FsTableBody } from "@/components/fsui/fstable/common";
import { FsTablePagination } from "@/components/fsui/fstable/pagination";

import { useFsTable } from "../fstable/use-fstable";

import { useRelationContentColumns } from "./hooks/use-relation-content-columns";
import { schemaError } from "./utils";

import type { ReactNode } from "react";

export interface RelationPickerListRef {
  refresh: () => void;
}

export interface RelationPickerListProps {
  schemaName: string;
  label?: ReactNode;
  /** Limits the list. The user can only filter within it. */
  initialFilter?: Filter;
  actions?: ReactNode;
  multiSelection?: boolean;
  /** The records that are ticked when the list opens. */
  initialSelection?: Entity[];
  onSelectionChange?: (selectedItems: Entity[]) => void;
}

const combineFilters = (base: Filter = {}, own: Filter): Filter => {
  if (Object.keys(own).length === 0) return base;
  return Object.keys(base).length === 0 ? own : { $and: [base, own] };
};

export const RelationPickerList = forwardRef<
  RelationPickerListRef,
  RelationPickerListProps
>(
  (
    {
      schemaName,
      label,
      initialFilter,
      actions,
      multiSelection,
      initialSelection = [],
      onSelectionChange,
    },
    ref,
  ) => {
    const { fastschema } = useFastSchema();
    const [filter, setFilter] = useState<Filter>({});
    const [pagination, setPagination] = useState({
      page: 1,
      limit: 10,
    });
    const schema = fastschema.schema(schemaName);
    const schemaDef = schema?.definition();
    const { tableColumns, dbColumns } = useRelationContentColumns({
      schemaName,
    });
    const pkCol = schemaDef?.primary_field ?? "id";
    const pkColIsNumber = isNumericFieldType(
      schemaDef?.fields.find((f) => f.name === pkCol)?.type as PKFieldType,
    );

    // The selected records by ID, also those of other pages. The table only knows
    // the rows of the current page.
    const selectedRecords = useRef(
      new Map(initialSelection.map((item) => [String(item[pkCol]), item])),
    );

    const query = useContentList({
      ...pagination,
      schemaName,
      filter: combineFilters(initialFilter, filter),
      select: dbColumns,
    });

    const { table, columnSizeVars } = useFsTable({
      columns: tableColumns,
      data: query.result?.items || [],
      pagination: {
        totalItems: query.result?.total || 0,
        itemsPerPage: query.result?.per_page || 10,
        currentPage: query.result?.current_page || 1,
        totalPages: query.result?.last_page || 1,
        onChange: (page: number, limit: number) => {
          setPagination({ page, limit });
        },
      },
      getRowId: (originalRow) => originalRow[pkCol] as PKType,
      multiSelection,
      initialRowSelection: Object.fromEntries(
        initialSelection.map((item) => [String(item[pkCol]), true]),
      ),
      onRowSelectionChange: (selectedRowIds) => {
        const rowsById = table.getRowModel().rowsById;
        const selectedItems = Object.keys(selectedRowIds)
          .filter((rowId) => selectedRowIds[rowId])
          .map(
            (rowId) =>
              rowsById[rowId]?.original ??
              selectedRecords.current.get(rowId) ?? {
                [pkCol]: pkColIsNumber ? Number(rowId) : rowId,
              },
          );
        selectedRecords.current = new Map(
          selectedItems.map((item) => [String(item[pkCol]), item]),
        );

        onSelectionChange?.(selectedItems);
      },
    });

    useImperativeHandle(ref, () => ({
      refresh: () => {
        query.reFetch();
        table.resetRowSelection();
      },
    }));

    if (query.error || !schema) {
      return <AlertError error={schemaError(schemaName, query.error)} />;
    }

    if (query.isLoading) {
      return <Loading />;
    }

    const firstHeaderGroup = table.getHeaderGroups()[0];
    const firstHeaderCol = firstHeaderGroup?.headers[0];
    return (
      // The table below is laid out at the sum of its column widths, which is
      // wider than the panel on a narrow screen. Without this scroll container
      // the dialog clips it instead of letting the user reach it.
      <div
        data-slot="table-container"
        className="h-full min-w-0 overflow-x-auto"
      >
        <div
          data-slot="table"
          role="table"
          className="flex h-full min-h-0 w-full flex-1 flex-col"
          style={{
            ...columnSizeVars,
            width: table.getTotalSize(),
            minWidth: "100%",
          }}
        >
          <div
            data-slot="table-header"
            role="rowgroup"
            className="bg-sidebar"
          >
            <div
              data-slot="table-header-row"
              role="row"
              className="hover:bg-muted/50 data-[state=selected]:bg-muted flex items-center justify-between border-b px-2 py-1 transition-colors"
            >
              <div
                data-slot="table-header-cell"
                role="columnheader"
              >
                {flexRender(
                  firstHeaderCol.column.columnDef.header,
                  firstHeaderCol.getContext(),
                )}
              </div>
              <div
                data-slot="table-header-cell"
                role="columnheader"
                className="flex items-center gap-2"
              >
                {label}
                <span>
                  ({query.result?.total || 0} item
                  {(query.result?.total || 0) === 1 ? "" : "s"})
                </span>
              </div>
              <div
                data-slot="table-header-cell"
                role="columnheader"
              >
                <FsFilter
                  schema={schema?.definition()}
                  value={filter}
                  onChange={(f) => setFilter(f || {})}
                  iconOnly
                />
              </div>
            </div>
          </div>
          <div
            className={cn(
              "flex min-h-0 flex-1 flex-col",
              query.isFetching ? "pointer-events-none opacity-50" : "",
            )}
          >
            <div className="flex flex-1 flex-col overflow-y-auto p-0">
              <FsTableBody table={table} />
            </div>
          </div>
          <div className="bg-sidebar flex items-end justify-between border-t px-3 py-2">
            {actions}
            <FsTablePagination
              table={table}
              minimal
            />
          </div>
        </div>
      </div>
    );
  },
);

RelationPickerList.displayName = "RelationPickerList";
