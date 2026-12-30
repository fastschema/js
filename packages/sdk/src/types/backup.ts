export type BackupState = "running" | "success" | "failed";

export interface BackupNotIncluded {
  /** Tables that belong to no schema. */
  tables: string[];
  /** Columns that belong to no field, as "table.column". */
  columns: string[];
  /** Tables of the app that are never in a backup. */
  left_out: { table: string; reason: string }[];
}

/** A backup of the database. The content of uploaded files is never in it. */
export interface Backup {
  id: string;
  /** The name of the file. */
  file: string;
  state: BackupState;
  /** Why it has failed, else empty. */
  error: string;
  created_by: string;
  started_at: string | null;
  finished_at: string | null;
  /** The size of the file in bytes, or 0 until it is complete. */
  size: number;
  rows: number;
  /** The number of tables that are finished. */
  tables: number;
  tables_total: number;
  /** What else is not in it. Null until the backup is complete. */
  not_included: BackupNotIncluded | null;
}

export interface BackupList {
  /** How many successful backups the server keeps. */
  keep: number;
  items: Backup[];
}
