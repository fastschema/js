import {
  useContentList,
  useFastSchema,
  type RelationPickerProps,
} from "fastschema/react";
import { CirclePlusIcon, RotateCwIcon, Trash2Icon } from "lucide-react";
import { Fragment, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  AlertError,
  DeleteConfirmDialog,
  getGlobalLinkComponent,
  slugToTitle,
} from "@/components/fsui/fscommon";
import { FsFilter } from "@/components/fsui/fsfilter";
import { FsTable } from "@/components/fsui/fstable/fstable";
import { FsTableEmptyState } from "@/components/fsui/fstable/table-empty-state";

import { useContentListColumns } from "./hooks/use-content-list-columns";
import { useContentDelete } from "./use-content-delete";
import { useContentListMeta } from "./use-content-list-meta";
import { schemaError } from "./utils";

import type { ColumnDef } from "@tanstack/react-table";
import type { Entity, PKType, Schema } from "fastschema";
import type { ReactNode } from "react";

export type ContentListProps<T extends Entity> = Omit<
  RelationPickerProps,
  "relationField"
> & {
  filter?: Parameters<typeof useContentList>[0]["filter"];
  initialPagination: {
    page: number;
    limit: number;
  };
  createButton?: ReactNode;
  createEditLink?: (id: string | number) => string;
  onFilterChange?: (
    filter: Parameters<typeof useContentList>[0]["filter"],
  ) => void;
  onPaginationChange?: (
    page: number,
    limit: number,
    options?: { replace?: boolean },
  ) => void;
  /**
   * Sort order in the format of the API: `field` or `-field`. Without
   * `onSortChange` the list keeps the order itself.
   */
  sort?: string;
  onSortChange?: (sort: string | undefined) => void;
  createColumns?: (schema?: Schema) => ColumnDef<T>[];
  /**
   * Row and bulk delete. Off for the Users and Roles pages: they carry their own
   * row actions, and their records are load-bearing (the last admin, a role
   * still assigned to users) in ways the generic content API does not guard.
   */
  enableDelete?: boolean;
};

export const ContentList = <T extends Entity>({
  schemaName,
  filter,
  initialPagination,
  createButton,
  createEditLink,
  onFilterChange,
  onPaginationChange,
  sort,
  onSortChange,
  createColumns,
  enableDelete = true,
}: ContentListProps<T>) => {
  const Link = getGlobalLinkComponent();
  const { fastschema } = useFastSchema();
  const [ownSort, setOwnSort] = useState<string>();
  const activeSort = onSortChange ? sort : ownSort;
  const [recordToDelete, setRecordToDelete] = useState<T | null>(null);
  const [bulkDeleteTarget, setBulkDeleteTarget] = useState<{
    rows: T[];
    clearSelection: () => void;
  } | null>(null);
  const columns = useContentListColumns<T>({
    schemaName,
    createEditLink,
    createColumns,
    onDeleteRecord: enableDelete ? setRecordToDelete : undefined,
  });
  const schema = fastschema.schema(schemaName, { strict: true });
  const label = slugToTitle(schemaName);

  const { result, isLoading, isFetching, error, reFetch } = useContentList<T>({
    ...initialPagination,
    schemaName,
    filter,
    sort: activeSort,
  });

  // The page is empty but the list is not: its last records were deleted, or the
  // address has a page number that is too high.
  const isPastEnd =
    onPaginationChange !== undefined &&
    !isFetching &&
    result?.items?.length === 0 &&
    result.total > 0;
  const lastPage = result?.last_page ?? 1;
  useEffect(() => {
    if (isPastEnd) {
      onPaginationChange(lastPage, initialPagination.limit, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPastEnd, lastPage]);

  useContentListMeta(schemaName, result?.total);

  const { deleteRecord, deleteRecords, isDeleting } = useContentDelete({
    schemaName,
    onDeleted: reFetch,
  });

  if (error || !schema) {
    return (
      <div className="space-y-3">
        <AlertError error={schemaError(schemaName, error)} />
        {schema && (
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={isFetching}
              onClick={reFetch}
            >
              <RotateCwIcon className={isFetching ? "animate-spin" : ""} />
              Try again
            </Button>
            {filter && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => onFilterChange?.(undefined)}
              >
                Clear filters
              </Button>
            )}
          </div>
        )}
      </div>
    );
  }

  const definition = schema.definition();
  const primaryField = definition.primary_field ?? "id";
  const recordLabel = (record: T) =>
    String(
      record[definition.label_field ?? primaryField] ?? record[primaryField],
    );

  const isFiltered = Boolean(filter);
  const emptyState = isFiltered ? (
    <FsTableEmptyState
      variant="no-matches"
      title="No records match the current filter"
      description={`Nothing in ${label} satisfies the filter you applied.`}
      action={
        <Button
          size="sm"
          variant="outline"
          onClick={() => onFilterChange?.(undefined)}
        >
          Clear filters
        </Button>
      }
    />
  ) : (
    <FsTableEmptyState
      variant="no-records"
      title={`No ${label} records yet`}
      description={`Create the first ${label} record to see it listed here.`}
      action={
        createButton || (
          <Button
            size="sm"
            asChild
          >
            <Link href={`/content/${schemaName}/create`}>
              <CirclePlusIcon />
              Create {label}
            </Link>
          </Button>
        )
      }
    />
  );

  return (
    <Fragment>
      <FsTable
        columns={columns}
        data={result?.items ?? []}
        isLoading={isLoading || isPastEnd}
        isFetching={isFetching}
        emptyState={emptyState}
        bulkActions={
          enableDelete
            ? ({ rows, clearSelection }) => (
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  onClick={() => setBulkDeleteTarget({ rows, clearSelection })}
                >
                  <Trash2Icon className="size-3.5" />
                  Delete
                </Button>
              )
            : undefined
        }
        pagination={{
          itemsPerPage: result?.per_page ?? 10,
          currentPage: result?.current_page || 1,
          totalItems: result?.total || 0,
          totalPages: result?.last_page || 1,
          onChange: onPaginationChange,
        }}
        sorting={{
          sort: activeSort,
          onChange:
            onSortChange ??
            ((next) => {
              setOwnSort(next);
              onPaginationChange?.(1, initialPagination.limit);
            }),
        }}
        selectionKey={JSON.stringify([initialPagination, filter, activeSort])}
        getRowId={(originalRow) => originalRow[primaryField] as PKType}
        actions={{
          left: (
            <FsFilter
              schema={definition}
              value={filter}
              onChange={onFilterChange}
            />
          ),
        }}
      />

      <DeleteConfirmDialog
        open={recordToDelete !== null}
        onOpenChange={(open) => !open && setRecordToDelete(null)}
        title={`Delete ${label}?`}
        description={
          recordToDelete
            ? `"${recordLabel(recordToDelete)}" will be removed.`
            : ""
        }
        isPending={isDeleting}
        onConfirm={async () => {
          if (!recordToDelete) return;
          const deleted = await deleteRecord(
            recordToDelete[primaryField] as PKType,
            recordLabel(recordToDelete),
          );
          if (deleted) {
            setRecordToDelete(null);
          }
        }}
      />

      <DeleteConfirmDialog
        open={bulkDeleteTarget !== null}
        onOpenChange={(open) => !open && setBulkDeleteTarget(null)}
        title={`Delete ${bulkDeleteTarget?.rows.length ?? 0} records?`}
        description={`The selected ${label} records will be removed.`}
        confirmLabel={`Delete ${bulkDeleteTarget?.rows.length ?? 0}`}
        isPending={isDeleting}
        onConfirm={async () => {
          if (!bulkDeleteTarget) return;
          const deleted = await deleteRecords(
            bulkDeleteTarget.rows.map((row) => row[primaryField] as PKType),
          );
          if (deleted) {
            bulkDeleteTarget.clearSelection();
            setBulkDeleteTarget(null);
          }
        }}
      />
    </Fragment>
  );
};
