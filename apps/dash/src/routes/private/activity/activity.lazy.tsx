import { createLazyRoute } from "@tanstack/react-router";
import { parseAsString, useQueryStates } from "nuqs";
import { useMemo, useState } from "react";

import { AlertError, Time } from "@/components/fsui/fscommon";
import { PageHeaderMeta, useSetPageInfo } from "@/components/fsui/fslayout";
import { FsTable } from "@/components/fsui/fstable/fstable";
import { Button } from "@/components/ui/button";
import { useApiKeyNames } from "@/hooks/use-api-key-names";
import { usePaginationSearchParams } from "@/hooks/use-list-search-params";
import { useUserNames } from "@/hooks/use-user-names";

import { ActionBadge } from "./activity-action-badge";
import { ActivityDiffDialog } from "./activity-diff-dialog";
import { ActivityFilterBar } from "./activity-filter-bar";
import { ActorLink, RecordLink } from "./activity-links";
import { useActivity } from "./use-activity";

import type { ActivityFilters } from "./activity-filters";
import type { ActivityRow } from "./use-activity";
import type { ColumnDef } from "@tanstack/react-table";

const DEFAULT_PAGE_SIZE = 20;

const NO_FILTERS = {
  schema: null,
  action: null,
  actor: null,
  actor_type: null,
  from: null,
  to: null,
};

const useFiltersInUrl = () => {
  const [params, setParams] = useQueryStates(
    {
      schema: parseAsString,
      action: parseAsString,
      actor: parseAsString,
      actor_type: parseAsString,
      from: parseAsString,
      to: parseAsString,
    },
    { history: "push" },
  );
  const filters = useMemo<ActivityFilters>(
    () =>
      Object.fromEntries(
        Object.entries(params).filter(([, value]) => value !== null),
      ),
    [params],
  );
  const setFilters = (next: ActivityFilters) => {
    const set = Object.entries(next).filter(([, value]) => value);
    setParams({ ...NO_FILTERS, ...Object.fromEntries(set) });
  };
  return [filters, setFilters] as const;
};

export const ActivityPage = () => {
  const [filters, setFilters] = useFiltersInUrl();
  const [{ page, limit: pageSize }, setPagination] =
    usePaginationSearchParams(DEFAULT_PAGE_SIZE);
  const [selected, setSelected] = useState<ActivityRow | null>(null);

  const { data, loading, error, forbidden, reload } = useActivity(
    filters,
    page,
    pageSize,
  );
  const rows = data?.items ?? [];
  const userNames = useUserNames([
    filters.actor,
    ...rows.map((row) =>
      (row.actor_type ?? "user") === "user" ? row.actor_id : undefined,
    ),
  ]);
  const keyNames = useApiKeyNames(
    rows.some((row) => row.actor_type === "api_key"),
  );
  const names = useMemo(
    () => ({ ...userNames, ...keyNames }),
    [userNames, keyNames],
  );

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
    setPagination({ page: 1 });
  };

  const columns = useMemo<ColumnDef<ActivityRow>[]>(
    () => [
      {
        accessorKey: "created_at",
        header: "Time",
        size: 190,
        cell: ({ row }) => (
          <span className="whitespace-nowrap">
            <Time
              value={row.original.created_at}
              format="datetime"
              fallback="-"
            />
          </span>
        ),
      },
      {
        accessorKey: "actor_id",
        header: "User",
        size: 160,
        cell: ({ row }) => (
          <span className="block truncate">
            <ActorLink
              row={row.original}
              names={names}
            />
          </span>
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
        cell: ({ row }) => <RecordLink row={row.original} />,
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
    [names],
  );

  return (
    <div className="grid grid-cols-1 gap-4">
      <ActivityFilterBar
        key={JSON.stringify(filters)}
        value={filters}
        actorName={filters.actor && names[filters.actor]}
        onApply={applyFilters}
      />

      {forbidden ? (
        <div className="text-muted-foreground rounded-md border p-6 text-center text-sm">
          You don&apos;t have permission to view the activity log.
        </div>
      ) : error ? (
        <div className="flex flex-col items-start gap-3">
          <AlertError
            title="The activity log could not be loaded"
            error={error}
          />
          <Button
            size="sm"
            variant="outline"
            onClick={reload}
          >
            Try again
          </Button>
        </div>
      ) : (
        <FsTable
          data={rows}
          columns={columns}
          isLoading={loading}
          getRowId={(row) => row.id}
          pagination={{
            totalItems: data?.total ?? 0,
            itemsPerPage: pageSize,
            currentPage: page,
            totalPages: Math.max(data?.last_page ?? 1, 1),
            onChange: (nextPage, nextLimit) => {
              setPagination({ page: nextPage, limit: nextLimit });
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
