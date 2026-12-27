import { PlayIcon } from "lucide-react";

import { Time } from "@/components/fsui/fscommon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import { formatDuration, STATES } from "./job-utils";

import type { ColumnDef } from "@tanstack/react-table";
import type { PluginJob } from "fastschema";

interface JobActions {
  /** False if this server runs no jobs. */
  enabled: boolean;
  onRun: (job: PluginJob) => void;
}

const JobError = ({ job: { name, error } }: { job: PluginJob }) => {
  const [message, ...stack] = error.trim().split("\n");
  const style = "text-muted-foreground text-xs break-words whitespace-normal";
  if (stack.length === 0) return <p className={style}>{message}</p>;
  return (
    <details className={style}>
      <summary aria-label={`${message}. Details of the error of ${name}`}>
        {message}
      </summary>
      <pre className="mt-1 max-h-40 overflow-auto whitespace-pre-wrap">
        {stack.join("\n")}
      </pre>
    </details>
  );
};

export const jobColumns = ({
  enabled,
  onRun,
}: JobActions): ColumnDef<PluginJob>[] => [
  {
    accessorKey: "name",
    header: "Job",
    size: 200,
    enableHiding: false,
    cell: ({ row: { original: job } }) => (
      <div className="min-w-0">
        <div
          className="truncate font-medium"
          title={job.name}
        >
          {job.name}
        </div>
        <div
          className="text-muted-foreground truncate text-xs"
          title={job.plugin}
        >
          {job.plugin}
        </div>
      </div>
    ),
  },
  {
    accessorKey: "schedule",
    header: "Schedule",
    size: 150,
    cell: ({ row: { original: job } }) => (
      <div className="min-w-0">
        <div className="truncate font-mono text-sm">{job.schedule}</div>
        <div className="text-muted-foreground truncate text-xs">
          {job.timezone}
        </div>
      </div>
    ),
  },
  {
    accessorKey: "state",
    header: "State",
    size: 280,
    cell: ({ row: { original: job } }) => (
      <div className="min-w-0 space-y-1">
        <Badge variant={STATES[job.state].variant}>
          {STATES[job.state].label}
        </Badge>
        {job.error && <JobError job={job} />}
      </div>
    ),
  },
  {
    accessorKey: "started_at",
    header: "Last run",
    size: 190,
    cell: ({ row: { original: job } }) => (
      <div className="min-w-0 text-sm">
        <Time
          value={job.started_at}
          format="datetime"
        />
        {job.finished_at && (
          <div className="text-muted-foreground text-xs">
            {formatDuration(job.duration_ms)}
          </div>
        )}
      </div>
    ),
  },
  {
    accessorKey: "next_run_at",
    header: "Next run",
    size: 190,
    cell: ({ row: { original: job } }) =>
      enabled && (
        <Time
          value={job.next_run_at}
          format="datetime"
        />
      ),
  },
  {
    id: "actions",
    header: "",
    size: 120,
    enableHiding: false,
    cell: ({ row: { original: job } }) => (
      <Button
        size="sm"
        variant="outline"
        disabled={!enabled || job.running}
        aria-label={`Run ${job.name} now`}
        onClick={() => onRun(job)}
      >
        <PlayIcon />
        Run now
      </Button>
    ),
  },
];
