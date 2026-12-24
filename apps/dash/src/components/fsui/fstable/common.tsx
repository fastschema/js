import { flexRender, type Column, type Table } from "@tanstack/react-table";

import { cn } from "@/lib/utils";

import { FsTableHeaderResizer } from "./column-header";
import { FsTableSkeleton } from "./table-skeleton";

import type { ReactNode } from "react";

const ariaSort = <TData,>(column: Column<TData>) => {
  if (!column.getCanSort()) return undefined;
  const order = column.getIsSorted();
  if (!order) return "none";
  return order === "asc" ? "ascending" : "descending";
};

export const FsTableHead = <TData,>({
  table,
  className,
}: {
  table: Table<TData>;
  className?: string;
}) => {
  return (
    <div
      data-slot="table-header"
      role="rowgroup"
      className={cn("bg-muted/50", className)}
    >
      {table.getHeaderGroups().map((headerGroup) => (
        <div
          data-slot="table-header-row"
          role="row"
          className="border-b"
          key={headerGroup.id}
        >
          {headerGroup.headers.map((header, i) => {
            const isLast = i === headerGroup.headers.length - 1;
            return (
              <div
                key={header.id}
                data-slot="table-header-cell"
                role="columnheader"
                aria-sort={ariaSort(header.column)}
                style={{
                  width: `calc(var(--header-${header?.id}-size) * 1px)`,
                }}
                className={
                  "text-foreground relative inline-flex h-10 items-center px-2 text-left align-middle font-medium whitespace-nowrap [&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]"
                }
              >
                {header.isPlaceholder
                  ? null
                  : flexRender(
                      header.column.columnDef.header,
                      header.getContext(),
                    )}
                <FsTableHeaderResizer
                  header={header}
                  isLast={isLast}
                />
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
};

export const FsTableBody = <TData,>({
  table,
  className,
}: {
  table: Table<TData>;
  className?: string;
}) => {
  return (
    <div
      data-slot="table-body"
      role="rowgroup"
      className={cn("[&_div:last-child]:border-0", className)}
    >
      {table.getRowModel().rows.map((row) => {
        return (
          <div
            key={row.id}
            data-slot="table-row"
            role="row"
            data-state={row.getIsSelected() && "selected"}
            className="hover:bg-muted/50 data-[state=selected]:bg-muted odd:bg-background even:bg-muted/40 border-b transition-colors"
          >
            {row.getVisibleCells().map((cell) => (
              <div
                data-slot="table-cell"
                role="cell"
                className="inline-flex items-center p-2 align-middle [&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]"
                key={cell.id}
                style={{
                  width: `calc(var(--col-${cell.column.id}-size) * 1px)`,
                }}
              >
                {flexRender(cell.column.columnDef.cell, cell.getContext())}
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
};

export const FsTableBodyGrid = <TData,>({
  table,
  className,
}: {
  table: Table<TData>;
  className?: string;
}) => {
  return (
    <div
      data-slot="table-body"
      className={cn("grid grid-cols-4 gap-4", className)}
    >
      {table.getRowModel().rows?.length ? (
        table.getRowModel().rows.map((row) => {
          return (
            <div
              key={row.id}
              data-slot="table-row"
              data-state={row.getIsSelected() && "selected"}
              className="group flex cursor-pointer flex-col gap-2"
            >
              {row.getVisibleCells().map((cell) => (
                <div
                  data-slot="table-cell"
                  className="inline-flex items-center p-2 align-middle [&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]"
                  key={cell.id}
                  style={{
                    width: `calc(var(--col-${cell.column.id}-size) * 1px)`,
                  }}
                >
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </div>
              ))}
            </div>
          );
        })
      ) : (
        <div className="hover:bg-muted/50 data-[state=selected]:bg-muted border-b transition-colors">
          <div className="p-2 text-center align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]">
            No results.
          </div>
        </div>
      )}
    </div>
  );
};

export const FsTableWrapper = <TData,>({
  table,
  columnSizeVars,
  className,
  isLoading,
  isFetching,
  emptyState,
  selectionBar,
  skeletonRows,
}: {
  table: Table<TData>;
  columnSizeVars: Record<string, number>;
  className?: string;
  isLoading?: boolean;
  isFetching?: boolean;
  emptyState?: ReactNode;
  selectionBar?: ReactNode;
  skeletonRows?: number;
}) => {
  const isEmpty = !isLoading && table.getRowModel().rows.length === 0;

  return (
    <div
      className={cn(
        "relative w-full overflow-hidden rounded-md border",
        className,
      )}
    >
      {/* Staleness is communicated here rather than by dimming the rows, which
          repainted the whole viewport on every page, sort and filter change. It
          floats on the top edge so an idle table has no stray rule above it. */}
      {isFetching && !isLoading && (
        <div
          aria-hidden="true"
          className="bg-muted absolute inset-x-0 top-0 z-20 h-0.5 overflow-hidden"
        >
          <div className="bg-primary animate-fs-indeterminate h-full w-1/3" />
        </div>
      )}
      <div
        data-slot="table-container"
        // The keyboard scrolls by the links in the rows. Without rows, the box
        // itself has to take the focus.
        {...(isEmpty && { role: "region", "aria-label": "Table", tabIndex: 0 })}
        // Horizontal scroll only: the table grows to its natural height and the
        // page scrolls. While loading, the skeleton spans the visible width, so
        // the wide header must not be allowed to raise a scrollbar over it.
        className={cn(
          "focus-visible:ring-ring relative mb-px w-full outline-none focus-visible:ring-2 focus-visible:ring-inset",
          isLoading ? "overflow-x-hidden" : "overflow-x-auto",
        )}
      >
        <div
          data-slot="table"
          role="table"
          aria-busy={isLoading || isFetching || undefined}
          className="w-full caption-bottom text-sm"
          style={{
            ...columnSizeVars,
            width: table.getTotalSize(),
            minWidth: "100%",
          }}
        >
          <FsTableHead table={table} />
          {isLoading ? (
            <FsTableSkeleton
              table={table}
              rows={skeletonRows}
            />
          ) : (
            <FsTableBody table={table} />
          )}
        </div>
      </div>
      {/* Outside the horizontal scroll box so it centres on the visible width
          instead of the full table width. */}
      {isEmpty && emptyState}
      {selectionBar}
    </div>
  );
};
