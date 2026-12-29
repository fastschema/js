import { createLazyRoute } from "@tanstack/react-router";
import { FsRequestError } from "fastschema";
import { useFastSchema } from "fastschema/react";
import { CirclePlusIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { DeleteConfirmDialog } from "@/components/fsui/fscommon";
import { useSetPageInfo } from "@/components/fsui/fslayout";
import { FsTable } from "@/components/fsui/fstable/fstable";
import { MessagePage } from "@/components/message-page";
import { Button } from "@/components/ui/button";
import { usePaginationSearchParams } from "@/hooks/use-list-search-params";
import { describeError } from "@/lib/describe-error";

import { apiKeyColumns } from "./api-key-columns";
import { CreateApiKeyDialog } from "./create-api-key-dialog";
import { useApiKeys } from "./use-api-keys";

import type { ApiKey } from "fastschema";

const DEFAULT_PAGE_SIZE = 20;

const explain = (error: Error) => {
  if (!(error instanceof FsRequestError) || error.status !== 403) {
    return describeError(error);
  }
  return /disabled/i.test(error.message)
    ? {
        title: "API keys are turned off",
        text: "The configuration of this server does not allow API keys, and it refuses the existing ones.",
      }
    : {
        title: "You do not have access",
        text: "Only users with a root role can manage API keys.",
      };
};

export const ApiKeysPage = () => {
  const { fastschema } = useFastSchema();
  const [{ page, limit }, setPagination] =
    usePaginationSearchParams(DEFAULT_PAGE_SIZE);
  const { data, loading, error, reload } = useApiKeys(page, limit);
  const [isCreating, setIsCreating] = useState(false);
  const [revoking, setRevoking] = useState<ApiKey>();
  const [isPending, setIsPending] = useState(false);
  const columns = useMemo(() => apiKeyColumns(setRevoking), []);

  useSetPageInfo({
    title: "API Keys",
    subtitle: "Access for programs, without the login of a person.",
    breadcrumbs: [{ title: "API Keys", href: "/api-keys" }],
    actions: data && !error && (
      <Button
        size="sm"
        onClick={() => setIsCreating(true)}
      >
        <CirclePlusIcon />
        Create
      </Button>
    ),
  });

  const revoke = async () => {
    if (!revoking) return;
    setIsPending(true);
    try {
      await fastschema.apiKeys().revoke(revoking.id);
      toast.success(`The key "${revoking.name}" is revoked`);
      setRevoking(undefined);
      reload();
    } catch (error_) {
      toast.error(
        error_ instanceof Error ? error_.message : "The key was not revoked",
      );
    } finally {
      setIsPending(false);
    }
  };

  if (error) {
    return (
      <MessagePage
        {...explain(error)}
        actions={
          <Button
            size="sm"
            variant="outline"
            onClick={reload}
          >
            Try again
          </Button>
        }
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      <FsTable
        data={data?.items ?? []}
        columns={columns}
        isLoading={loading && !data}
        isFetching={loading}
        getRowId={(row) => row.id}
        emptyState={
          <p className="text-muted-foreground p-6 text-center text-sm">
            There are no API keys yet.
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
      {data && (
        <CreateApiKeyDialog
          open={isCreating}
          maxLifetime={data.max_lifetime}
          hasMcp={!!fastschema.state().appConfig?.mcp}
          onOpenChange={setIsCreating}
          onCreated={reload}
        />
      )}
      <DeleteConfirmDialog
        open={!!revoking}
        onOpenChange={(open) => !open && setRevoking(undefined)}
        title={`Revoke the key "${revoking?.name ?? ""}"?`}
        description="Programs that use this key lose their access at once."
        confirmLabel="Revoke"
        isPending={isPending}
        onConfirm={revoke}
      />
    </div>
  );
};

export const apiKeysLazyRoute = createLazyRoute("/privateRoute/api-keys")({
  component: ApiKeysPage,
});
