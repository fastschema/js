import type { PluginJobState } from "fastschema";

export const STATES: Record<
  PluginJobState,
  {
    label: string;
    variant: "outline" | "secondary" | "success" | "destructive";
  }
> = {
  "": { label: "never run", variant: "outline" },
  waiting: { label: "waiting", variant: "secondary" },
  running: { label: "running", variant: "secondary" },
  success: { label: "success", variant: "success" },
  failed: { label: "failed", variant: "destructive" },
  interrupted: { label: "interrupted", variant: "destructive" },
};

/** "250 ms", "4.2 s" or "3 min 5 s" */
export const formatDuration = (ms: number): string => {
  if (ms < 1000) return `${ms} ms`;
  if (ms < 60_000) return `${(Math.floor(ms / 100) / 10).toString()} s`;
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60)} min ${seconds % 60} s`;
};
