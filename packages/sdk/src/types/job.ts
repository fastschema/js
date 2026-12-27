/**
 * Empty if the job has never run. "waiting" is for other jobs to end, and
 * "interrupted" means that the server has stopped during the run.
 */
export type PluginJobState =
  | ""
  | "waiting"
  | "running"
  | "success"
  | "failed"
  | "interrupted";

export interface PluginJob {
  plugin: string;
  /** Unique in the plugin. */
  name: string;
  /** Five cron fields, or a shortcut such as "@daily". */
  schedule: string;
  /** The name of the time zone of the schedule. */
  timezone: string;
  /** The time limit in seconds. */
  timeout: number;
  next_run_at: string | null;
  /** True for the states "waiting" and "running". */
  running: boolean;
  /** Of the last run, as the fields below. */
  state: PluginJobState;
  error: string;
  scheduled_at: string | null;
  started_at: string | null;
  finished_at: string | null;
  duration_ms: number;
  /** When the last successful run started. */
  last_success_at: string | null;
}

export interface PluginJobList {
  /** False if the server that answers runs no jobs. */
  enabled: boolean;
  items: PluginJob[];
}
