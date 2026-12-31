import { createLazyRoute } from "@tanstack/react-router";
import { useFastSchema } from "fastschema/react";
import { RefreshCwIcon } from "lucide-react";
import { parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { useCallback, useMemo, useState } from "react";

import { useSetPageInfo } from "@/components/fsui/fslayout";
import { FsTable } from "@/components/fsui/fstable/fstable";
import { Button } from "@/components/ui/button";
import { usePaginationSearchParams } from "@/hooks/use-list-search-params";

import { deliveryColumns } from "./delivery-columns";
import { DeliveryDialog } from "./delivery-dialog";
import { DeliveryFilterBar } from "./delivery-filter-bar";
import { useLoad } from "./use-load";
import { WebhookError } from "./webhook-error";

const DEFAULT_PAGE_SIZE = 20;

export const DeliveriesPage = () => {
  const { fastschema } = useFastSchema();
  const [{ webhook, status }, setFilters] = useQueryStates(
    {
      webhook: parseAsString,
      status: parseAsStringLiteral(["pending", "success", "failed"]),
    },
    { history: "push" },
  );
  const [{ page, limit }, setPagination] =
    usePaginationSearchParams(DEFAULT_PAGE_SIZE);
  const [selected, setSelected] = useState<string>();

  const loadWebhooks = useCallback(
    () => fastschema.webhooks().list(),
    [fastschema],
  );
  const { data: webhooks } = useLoad(loadWebhooks);
  const load = useCallback(
    () =>
      fastschema.webhooks().deliveries({
        webhook: webhook ?? undefined,
        status: status ?? undefined,
        page,
        limit,
      }),
    [fastschema, webhook, status, page, limit],
  );
  const { data, loading, error, reload } = useLoad(load);

  const columns = useMemo(() => {
    const names = Object.fromEntries(
      (webhooks?.items ?? []).map(({ id, name }) => [id, name]),
    );
    return deliveryColumns(names, setSelected);
  }, [webhooks]);

  useSetPageInfo({
    title: "Webhook deliveries",
    subtitle: "The messages for the receivers and their answers.",
    breadcrumbs: [
      { title: "Webhooks", href: "/webhooks" },
      { title: "Deliveries", href: "/webhooks/deliveries" },
    ],
    actions: data && !error && (
      <Button
        size="sm"
        variant="outline"
        disabled={loading}
        onClick={reload}
      >
        <RefreshCwIcon />
        Refresh
      </Button>
    ),
  });

  if (error) {
    return (
      <WebhookError
        error={error}
        onRetry={reload}
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      <DeliveryFilterBar
        webhooks={webhooks?.items ?? []}
        webhook={webhook}
        status={status}
        onChange={(filters) => {
          setFilters(filters as Parameters<typeof setFilters>[0]);
          setPagination({ page: 1 });
        }}
      />
      <FsTable
        data={data?.items ?? []}
        columns={columns}
        isLoading={loading && !data}
        isFetching={loading}
        getRowId={(row) => row.id}
        emptyState={
          <p className="text-muted-foreground p-6 text-center text-sm">
            There are no deliveries.
          </p>
        }
        pagination={{
          totalItems: data?.total ?? 0,
          itemsPerPage: limit,
          currentPage: page,
          totalPages: Math.max(data?.last_page ?? 1, 1),
          onChange: (nextPage, nextLimit) => {
            setPagination({ page: nextPage, limit: nextLimit });
          },
        }}
      />
      <DeliveryDialog
        id={selected}
        onClose={() => {
          setSelected(undefined);
          reload();
        }}
        onResent={reload}
      />
    </div>
  );
};

export const deliveriesLazyRoute = createLazyRoute(
  "/privateRoute/webhooks/deliveries",
)({
  component: DeliveriesPage,
});
