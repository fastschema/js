import { flexRender, type Table } from "@tanstack/react-table";
import { Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";

import { FsTableHeaderResizer } from "./column-header";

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
      className={className}
    >
      {table.getHeaderGroups().map((headerGroup) => (
        <div
          data-slot="table-header-row"
          className="hover:bg-muted/50 data-[state=selected]:bg-muted border-b transition-colors"
          key={headerGroup.id}
        >
          {headerGroup.headers.map((header, i) => {
            const isLast = i === headerGroup.headers.length - 1;
            return (
              <div
                key={header.id}
                data-slot="table-header-cell"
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
      className={cn("[&_div:last-child]:border-0", className)}
    >
      {table.getRowModel().rows?.length ? (
        table.getRowModel().rows.map((row) => {
          return (
            <div
              key={row.id}
              data-slot="table-row"
              data-state={row.getIsSelected() && "selected"}
              className="hover:bg-muted/50 data-[state=selected]:bg-muted odd:bg-background even:bg-muted/40 border-b transition-colors"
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
}: {
  table: Table<TData>;
  columnSizeVars: Record<string, number>;
  className?: string;
  isLoading?: boolean;
}) => {
  return (
    <div className={cn("w-full rounded-md border", className)}>
      <div
        data-slot="table-container"
        className={cn(
          "relative w-full",
          // During load the body is replaced by a centered spinner; suppress the
          // horizontal scrollbar the wide header would otherwise trigger.
          isLoading ? "overflow-x-hidden" : "overflow-x-auto",
        )}
      >
        <div
          data-slot="table"
          className="w-full caption-bottom text-sm"
          style={{
            ...columnSizeVars,
            width: table.getTotalSize(),
            minWidth: "100%",
          }}
        >
          <FsTableHead table={table} />
          {!isLoading && <FsTableBody table={table} />}
        </div>
      </div>
      {/* The spinner sits outside the horizontal scroll container so it spans
          the visible width and never widens the table (no stray scrollbar),
          while the header above stays visible during load. */}
      {isLoading && (
        <div className="text-muted-foreground flex items-center justify-center gap-2 p-6">
          <Loader2 className="size-4 animate-spin" />
          <span className="text-sm">Loading...</span>
        </div>
      )}
    </div>
  );
};
