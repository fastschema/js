import { createLazyRoute } from "@tanstack/react-router";
import { FsRequestError } from "fastschema";
import { useFastSchema } from "fastschema/react";
import { CirclePlusIcon } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { DeleteConfirmDialog } from "@/components/fsui/fscommon";
import { useSetPageInfo } from "@/components/fsui/fslayout";
import { FsTable } from "@/components/fsui/fstable/fstable";
import { MessagePage } from "@/components/message-page";
import { Button } from "@/components/ui/button";
import { describeError } from "@/lib/describe-error";

import { useLoad } from "../webhooks/use-load";

import { backupColumns } from "./backup-columns";
import { BackupDialog } from "./backup-dialog";

import type { Backup } from "fastschema";

const REFRESH_MS = 2000;

const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

const explain = (error: Error) => {
  const status = error instanceof FsRequestError ? error.status : 0;
  if (status === 403) {
    return {
      title: "You do not have access",
      text: "Only users with a root role can manage backups.",
    };
  }
  return status === 404
    ? {
        title: "Backups are turned off",
        text: "Set BACKUP_ENABLED to true in the configuration of the server.",
      }
    : describeError(error);
};

export const BackupsPage = () => {
  const { fastschema } = useFastSchema();
  const load = useCallback(() => fastschema.backups().list(), [fastschema]);
  const { data, loading, error, reload } = useLoad(load);
  const [isCreating, setIsCreating] = useState(false);
  const [deleted, setDeleted] = useState<Backup>();
  const [isPending, setIsPending] = useState(false);

  const isRunning = !!data?.items.some(({ state }) => state === "running");
  useEffect(() => {
    if (!isRunning || loading || error) return;
    const timer = setTimeout(reload, REFRESH_MS);
    return () => clearTimeout(timer);
  }, [isRunning, loading, error, reload]);

  const columns = useMemo(
    () =>
      backupColumns({
        onDelete: setDeleted,
        onDownload: ({ id, file }) => {
          // This request renews the session. The link cannot do that.
          fastschema
            .backups()
            .get(id)
            .then(() => {
              const link = document.createElement("a");
              link.href = fastschema.backups().downloadUrl(id);
              link.download = file;
              link.click();
            })
            .catch((error_: unknown) => {
              toast.error(messageOf(error_));
              reload();
            });
        },
      }),
    [fastschema, reload],
  );

  useSetPageInfo({
    title: "Backups",
    subtitle:
      "Encrypted copies of the database, without the content of uploaded files.",
    breadcrumbs: [{ title: "Backups", href: "/backups" }],
    actions: data && !error && (
      <Button
        size="sm"
        disabled={isRunning}
        onClick={() => setIsCreating(true)}
      >
        <CirclePlusIcon />
        Create
      </Button>
    ),
  });

  const confirmDelete = async () => {
    if (!deleted) return;
    setIsPending(true);
    try {
      await fastschema.backups().delete(deleted.id);
      toast.success("The backup is deleted");
      setDeleted(undefined);
      reload();
    } catch (error_) {
      toast.error(messageOf(error_));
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
      <p className="bg-muted rounded-md px-3 py-2 text-sm">
        Store the files on another computer. The command{" "}
        <code className="font-mono text-xs">fastschema backup restore</code>{" "}
        restores one into an empty database.
      </p>
      <FsTable
        data={data?.items ?? []}
        columns={columns}
        isLoading={loading && !data}
        isFetching={loading}
        getRowId={(row) => row.id}
        emptyState={
          <p className="text-muted-foreground p-6 text-center text-sm">
            There are no backups yet.
          </p>
        }
      />
      <BackupDialog
        open={isCreating}
        keep={data?.keep ?? 0}
        onClose={() => setIsCreating(false)}
        onStarted={() => {
          setIsCreating(false);
          reload();
        }}
      />
      <DeleteConfirmDialog
        open={!!deleted}
        onOpenChange={(open) => !open && setDeleted(undefined)}
        title="Delete the backup?"
        description={`The file ${deleted?.file ?? ""} is removed from the server.`}
        isPending={isPending}
        onConfirm={confirmDelete}
      />
    </div>
  );
};

export const backupsLazyRoute = createLazyRoute("/privateRoute/backups")({
  component: BackupsPage,
});
