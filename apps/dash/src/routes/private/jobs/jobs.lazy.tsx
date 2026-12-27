import { createLazyRoute } from "@tanstack/react-router";
import { FsRequestError } from "fastschema";
import { useFastSchema } from "fastschema/react";
import { useCallback, useEffect, useMemo } from "react";
import { toast } from "sonner";

import { useSetPageInfo } from "@/components/fsui/fslayout";
import { FsTable } from "@/components/fsui/fstable/fstable";
import { MessagePage } from "@/components/message-page";
import { Button } from "@/components/ui/button";
import { describeError } from "@/lib/describe-error";

import { useLoad } from "../webhooks/use-load";

import { jobColumns } from "./job-columns";

import type { PluginJob } from "fastschema";

const REFRESH_MS = 2000;

const explain = (error: Error) => {
  const status = error instanceof FsRequestError ? error.status : 0;
  if (status === 403) {
    return {
      title: "You do not have access",
      text: "Only users with a root role can manage jobs.",
    };
  }
  return status === 404
    ? {
        title: "There are no jobs",
        text: "No plugin of this server has a job.",
      }
    : describeError(error);
};

export const JobsPage = () => {
  const { fastschema } = useFastSchema();
  const load = useCallback(() => fastschema.jobs().list(), [fastschema]);
  const { data, loading, error, reload } = useLoad(load);

  const isRunning = !!data?.items.some(({ running }) => running);
  useEffect(() => {
    if (!isRunning || loading || error) return;
    const timer = setTimeout(reload, REFRESH_MS);
    return () => clearTimeout(timer);
  }, [isRunning, loading, error, reload]);

  const enabled = data?.enabled ?? true;
  const columns = useMemo(
    () =>
      jobColumns({
        enabled,
        onRun: ({ plugin, name }: PluginJob) => {
          fastschema
            .jobs()
            .run(plugin, name)
            .then(() => toast.success(`The job "${name}" is started`))
            .catch((error_: unknown) =>
              toast.error(
                error_ instanceof Error ? error_.message : String(error_),
              ),
            )
            .finally(reload);
        },
      }),
    [enabled, fastschema, reload],
  );

  useSetPageInfo({
    title: "Jobs",
    subtitle: "Functions of plugins that run on a schedule.",
    breadcrumbs: [{ title: "Jobs", href: "/jobs" }],
    actions: data && !error && (
      <Button
        size="sm"
        variant="outline"
        disabled={loading}
        onClick={reload}
      >
        Refresh
      </Button>
    ),
  });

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
      {!enabled && (
        <p
          role="status"
          className="bg-muted rounded-md px-3 py-2 text-sm"
        >
          This server runs no jobs, because APP_PLUGIN_JOBS is false.
        </p>
      )}
      <FsTable
        data={data?.items ?? []}
        columns={columns}
        isLoading={loading && !data}
        isFetching={loading}
        getRowId={({ plugin, name }) => `${plugin}/${name}`}
      />
    </div>
  );
};

export const jobsLazyRoute = createLazyRoute("/privateRoute/jobs")({
  component: JobsPage,
});
