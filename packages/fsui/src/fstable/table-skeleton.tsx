import { Skeleton } from "@/components/ui/skeleton";

import type { Table } from "@tanstack/react-table";

/**
 * Placeholder rows for the first load only. Row height matches a real row so
 * the table does not jump once the data arrives.
 */
export const FsTableSkeleton = <TData,>({
  table,
  rows = 10,
}: {
  table: Table<TData>;
  rows?: number;
}) => {
  const columns = table.getVisibleLeafColumns();

  return (
    <div
      data-slot="table-body"
      aria-hidden="true"
    >
      {Array.from({ length: rows }, (_, rowIndex) => (
        <div
          key={rowIndex}
          data-slot="table-row"
          className="odd:bg-background even:bg-muted/40 border-b"
        >
          {columns.map((column) => (
            <div
              key={column.id}
              data-slot="table-cell"
              className="inline-flex items-center p-2 align-middle"
              style={{ width: `calc(var(--col-${column.id}-size) * 1px)` }}
            >
              <Skeleton className="h-4 w-full" />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
};
