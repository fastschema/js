import { createLazyRoute } from "@tanstack/react-router";
import { formatDate } from "date-fns";
import { useMemo, useState } from "react";

import { PageHeaderMeta, useSetPageInfo } from "@/components/fsui/fslayout";
import { FsTable } from "@/components/fsui/fstable/fstable";
import { Button } from "@/components/ui/button";
import { shortenUuid } from "@/lib/utils";

import { ActionBadge } from "./activity-action-badge";
import { ActivityDiffDialog } from "./activity-diff-dialog";
import { ActivityFilterBar } from "./activity-filter-bar";
import { useActivity } from "./use-activity";

import type { ActivityFilters, ActivityRow } from "./use-activity";
import type { ColumnDef } from "@tanstack/react-table";

const DEFAULT_PAGE_SIZE = 20;

const shortActor = (row: ActivityRow): string => {
  if (row.actor_type && row.actor_type !== "user") return row.actor_type;
  if (row.actor_id) return `user · ${row.actor_id.slice(0, 8)}…`;
  return row.actor_type ?? "—";
};

export const ActivityPage = () => {
  const [filters, setFilters] = useState<ActivityFilters>({});
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [selected, setSelected] = useState<ActivityRow | null>(null);

  const { data, loading, forbidden } = useActivity(filters, page, pageSize);

  useSetPageInfo({
    title: "Activity",
    subtitle: "Audit trail of create, update and delete operations.",
    breadcrumbs: [{ title: "Activity", href: "/activity" }],
    // Placeholder until the first page resolves, so the title does not shift.
    metaItems: (
      <PageHeaderMeta>
        {loading || data?.total === undefined ? (
          <span
            aria-hidden="true"
            className="invisible"
          >
            0 events
          </span>
        ) : (
          <span>
            {data.total} {data.total === 1 ? "event" : "events"}
          </span>
        )}
      </PageHeaderMeta>
    ),
  });

  const applyFilters = (next: ActivityFilters) => {
    setFilters(next);
    setPage(1);
  };

  const columns = useMemo<ColumnDef<ActivityRow>[]>(
    () => [
      {
        accessorKey: "created_at",
        header: "Time",
        size: 190,
        cell: ({ row }) => (
          <span className="whitespace-nowrap">
            {row.original.created_at
              ? formatDate(new Date(row.original.created_at), "PP pp")
              : "—"}
          </span>
        ),
      },
      {
        accessorKey: "actor_id",
        header: "Actor",
        size: 160,
        cell: ({ row }) => (
          <span className="whitespace-nowrap">{shortActor(row.original)}</span>
        ),
      },
      {
        accessorKey: "action",
        header: "Action",
        size: 110,
        cell: ({ row }) => <ActionBadge action={row.original.action} />,
      },
      {
        accessorKey: "schema_name",
        header: "Schema",
        size: 150,
        cell: ({ row }) => (
          <span className="font-mono whitespace-nowrap">
            {row.original.schema_name}
          </span>
        ),
      },
      {
        accessorKey: "record_id",
        header: "Record",
        size: 150,
        cell: ({ row }) => (
          <span
            className="font-mono whitespace-nowrap"
            title={row.original.record_id}
          >
            {shortenUuid(row.original.record_id ?? "")}
          </span>
        ),
      },
      {
        id: "details",
        header: "",
        size: 90,
        enableHiding: false,
        cell: ({ row }) => (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setSelected(row.original)}
          >
            Details
          </Button>
        ),
      },
    ],
    [],
  );

  const rows = data?.items ?? [];

  return (
    <div className="grid grid-cols-1 gap-4">
      <ActivityFilterBar
        value={filters}
        onApply={applyFilters}
      />

      {forbidden ? (
        <div className="text-muted-foreground rounded-md border p-6 text-center text-sm">
          You don&apos;t have permission to view the activity log.
        </div>
      ) : (
        <FsTable
          data={rows}
          columns={columns}
          isLoading={loading}
          getRowId={(row) => row.id}
          actions={{
            left: (
              <span className="text-muted-foreground text-sm">
                {data ? `${data.total} entries` : ""}
              </span>
            ),
          }}
          pagination={{
            totalItems: data?.total ?? 0,
            itemsPerPage: pageSize,
            currentPage: page,
            totalPages: data?.last_page ?? 1,
            onChange: (nextPage, nextLimit) => {
              setPage(nextPage);
              setPageSize(nextLimit);
            },
          }}
        />
      )}

      <ActivityDiffDialog
        row={selected}
        open={selected !== null}
        onOpenChange={(open) => !open && setSelected(null)}
      />
    </div>
  );
};

export const activityLazyRoute = createLazyRoute("/privateRoute/activity")({
  component: ActivityPage,
});
