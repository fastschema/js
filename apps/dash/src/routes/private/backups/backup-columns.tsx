import { DownloadIcon, Trash2Icon } from "lucide-react";

import { Time } from "@/components/fsui/fscommon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

import { describeProblem, formatSize, missingParts } from "./backup-utils";

import type { ColumnDef } from "@tanstack/react-table";
import type { Backup, BackupState } from "fastschema";

const VARIANTS = {
  running: "secondary",
  success: "success",
  failed: "destructive",
} as const satisfies Record<BackupState, string>;

const StateCell = ({ backup }: { backup: Backup }) => {
  const { state, error, rows, tables, tables_total } = backup;
  return (
    <div className="min-w-0 space-y-1">
      <Badge variant={VARIANTS[state]}>{state}</Badge>
      {state === "running" && (
        <div className="text-muted-foreground space-y-1 text-xs">
          <Progress
            aria-label={`Progress of ${backup.file}`}
            value={tables_total && (tables / tables_total) * 100}
          />
          {tables} of {tables_total} tables, {rows.toLocaleString("en-US")} rows
        </div>
      )}
      {error && (
        <p className="text-muted-foreground text-xs break-words whitespace-normal">
          {error}
        </p>
      )}
    </div>
  );
};

export const backupColumns = (actions: {
  onDownload: (backup: Backup) => void;
  onDelete: (backup: Backup) => void;
}): ColumnDef<Backup>[] => [
  {
    accessorKey: "file",
    header: "Backup",
    size: 420,
    enableHiding: false,
    cell: ({ row: { original: backup } }) => (
      <div className="min-w-0 space-y-1">
        <div
          className="truncate font-mono text-xs"
          title={backup.file}
        >
          {backup.file}
        </div>
        {backup.state === "success" && (
          <p className="text-muted-foreground text-xs break-words whitespace-normal">
            Not in it: {missingParts(backup).join("; ")}
          </p>
        )}
        {backup.problems.length > 0 && (
          <div className="text-destructive text-xs break-words whitespace-normal">
            This kind of database cannot restore some values. Correct them and
            make another backup:
            <ul className="list-disc pl-4">
              {backup.problems.map((problem) => (
                <li key={`${problem.table}.${problem.column}`}>
                  {describeProblem(problem)}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    ),
  },
  {
    accessorKey: "state",
    header: "State",
    size: 220,
    cell: ({ row }) => <StateCell backup={row.original} />,
  },
  {
    accessorKey: "started_at",
    header: "Started",
    size: 190,
    cell: ({ row: { original: backup } }) => (
      <div className="min-w-0 text-sm">
        <Time
          value={backup.started_at}
          format="datetime"
        />
        <div className="text-muted-foreground truncate text-xs">
          by {backup.created_by}
        </div>
      </div>
    ),
  },
  {
    accessorKey: "size",
    header: "Size",
    size: 130,
    cell: ({ row: { original: backup } }) =>
      backup.state === "success" && (
        <div className="text-sm">
          {formatSize(backup.size)}
          <div className="text-muted-foreground text-xs">
            {backup.rows.toLocaleString("en-US")} rows
          </div>
        </div>
      ),
  },
  {
    id: "actions",
    header: "",
    size: 100,
    enableHiding: false,
    cell: ({ row: { original: backup } }) =>
      backup.state !== "running" && (
        <div className="flex justify-end gap-1">
          {backup.state === "success" && (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Download ${backup.file}`}
              onClick={() => actions.onDownload(backup)}
            >
              <DownloadIcon />
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Delete ${backup.file}`}
            onClick={() => actions.onDelete(backup)}
          >
            <Trash2Icon />
          </Button>
        </div>
      ),
  },
];
