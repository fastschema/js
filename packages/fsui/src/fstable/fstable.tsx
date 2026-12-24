"use no memo";

import { useEffect } from "react";

import { cn } from "@/lib/utils";

import { FsTableWrapper } from "./common";
import { useFsTable, type UseFsTableParams } from "./use-fstable";
import { FsTablePagination } from "./pagination";
import { FsTableSelectionBar } from "./table-selection-bar";
import { FsTableToolbar } from "./toolbar";

import type { ReactNode } from "react";

export interface FsTableProps<TData, TValue>
  extends UseFsTableParams<TData, TValue> {
  className?: string;
  isLoading?: boolean;
  /** A background refetch. Rows stay live; only the progress bar reacts. */
  isFetching?: boolean;
  emptyState?: ReactNode;
  /**
   * Names the rows on screen, such as the page and the filter. The selection is
   * cleared when it changes, so an action never includes rows out of sight.
   */
  selectionKey?: string;
  /** Filled with the rows currently ticked, plus a way to drop the selection. */
  bulkActions?: (context: {
    rows: TData[];
    clearSelection: () => void;
  }) => ReactNode;
  actions?: {
    left?: ReactNode;
    right?: ReactNode;
  };
}

export function FsTable<TData, TValue>({
  className,
  isLoading,
  isFetching,
  emptyState,
  selectionKey,
  bulkActions,
  actions,
  ...props
}: FsTableProps<TData, TValue>) {
  const { table, columnSizeVars } = useFsTable<TData, TValue>(props);
  const selectedRows = table.getSelectedRowModel().rows;
  const clearSelection = () => table.resetRowSelection();

  useEffect(() => {
    table.resetRowSelection();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectionKey]);

  return (
    <div className={cn("max-w-full space-y-3", className)}>
      <FsTableToolbar
        table={table}
        actions={actions}
      />
      <FsTableWrapper
        table={table}
        columnSizeVars={columnSizeVars}
        isLoading={isLoading}
        skeletonRows={props.pagination?.itemsPerPage}
        emptyState={emptyState}
        isFetching={isFetching}
        selectionBar={
          <FsTableSelectionBar
            count={selectedRows.length}
            onClear={clearSelection}
            actions={bulkActions?.({
              rows: selectedRows.map((row) => row.original),
              clearSelection,
            })}
          />
        }
      />
      <FsTablePagination table={table} />
    </div>
  );
}
