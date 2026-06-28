import { createLazyRoute } from "@tanstack/react-router";
import { formatDate } from "date-fns";
import { useState } from "react";

import { useSetPageInfo } from "@/components/fsui/fslayout";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { shortenUuid } from "@/lib/utils";

import { ActionBadge } from "./activity-action-badge";
import { ActivityDiffDialog } from "./activity-diff-dialog";
import { ActivityFilterBar } from "./activity-filter-bar";
import { useActivity } from "./use-activity";

import type { ActivityFilters, ActivityRow } from "./use-activity";

const PAGE_SIZE = 20;

const shortActor = (row: ActivityRow): string => {
  if (row.actor_type && row.actor_type !== "user") return row.actor_type;
  if (row.actor_id) return `user · ${row.actor_id.slice(0, 8)}…`;
  return row.actor_type ?? "—";
};

export const ActivityPage = () => {
  useSetPageInfo({
    title: "Activity",
    breadcrumbs: [{ title: "Activity", href: "/activity" }],
  });

  const [filters, setFilters] = useState<ActivityFilters>({});
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<ActivityRow | null>(null);

  const { data, loading, forbidden } = useActivity(filters, page, PAGE_SIZE);

  const applyFilters = (next: ActivityFilters) => {
    setFilters(next);
    setPage(1);
  };

  const rows = data?.items ?? [];
  const lastPage = data?.last_page ?? 1;

  return (
    <div className="grid gap-4 p-4">
      <div>
        <h1 className="text-xl font-semibold">Activity</h1>
        <p className="text-muted-foreground text-sm">
          Audit trail of create, update and delete operations.
        </p>
      </div>

      <ActivityFilterBar
        value={filters}
        onApply={applyFilters}
      />

      {forbidden ? (
        <div className="text-muted-foreground rounded-md border p-6 text-center text-sm">
          You don&apos;t have permission to view the activity log.
        </div>
      ) : (
        <div className="rounded-md border">
          <table className="w-full text-sm">
            <thead className="text-muted-foreground border-b">
              <tr className="text-left">
                <th className="p-2 font-medium">Time</th>
                <th className="p-2 font-medium">Actor</th>
                <th className="p-2 font-medium">Action</th>
                <th className="p-2 font-medium">Schema</th>
                <th className="p-2 font-medium">Record</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={5}
                    className="p-6 text-center"
                  >
                    <Spinner className="mx-auto" />
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="text-muted-foreground p-6 text-center"
                  >
                    No activity found.
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr
                    key={row.id}
                    className="hover:bg-muted/50 cursor-pointer border-b last:border-0"
                    onClick={() => setSelected(row)}
                  >
                    <td className="p-2 whitespace-nowrap">
                      {row.created_at
                        ? formatDate(new Date(row.created_at), "PP pp")
                        : "—"}
                    </td>
                    <td className="p-2 whitespace-nowrap">{shortActor(row)}</td>
                    <td className="p-2">
                      <ActionBadge action={row.action} />
                    </td>
                    <td className="p-2 font-mono">{row.schema_name}</td>
                    <td
                      className="p-2 font-mono whitespace-nowrap"
                      title={row.record_id}
                    >
                      {shortenUuid(row.record_id ?? "")}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {!forbidden && (
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground text-sm">
            {data ? `${data.total} entries` : ""}
          </span>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <span className="text-sm">
              {page} / {lastPage || 1}
            </span>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= lastPage || loading}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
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
