import type { Entity } from "./app";

export interface ContentVersion {
  number: number;
  action: "baseline" | "create" | "update" | "restore";
  /** The number of the version that was restored, or 0. */
  restored_from: number;
  actor_id: string | null;
  actor_type: "user" | "api_key" | "guest" | "system";
  /** The number of bytes of the data. Only users with a root role get it. */
  size?: number;
  created_at: string;
}

export interface ContentVersionList {
  total: number;
  per_page: number;
  current_page: number;
  last_page: number;
  items: ContentVersion[];
}

/** A field of a version that is not shown or was not restored. */
export interface SkippedVersionField {
  field: string;
  reason:
    | "field_removed"
    | "not_in_version"
    | "excluded"
    | "hidden"
    | "type_changed"
    | "invalid"
    | "related_missing"
    | "changed";
}

export interface ContentVersionData extends ContentVersion {
  /** Null if the version was too large to be stored. */
  data: Record<string, unknown> | null;
  skipped?: SkippedVersionField[];
}

export interface ContentVersionChanges {
  changes: Record<string, { old: unknown; new: unknown }>;
  /** The names of the changed fields in the order of the schema. */
  changed: string[];
  skipped?: SkippedVersionField[];
  /** True if fields have changed too whose values versions do not store. */
  not_stored?: boolean;
  /** The fields of them that the schema excludes and that you can see. */
  not_stored_fields?: string[];
}

export interface RestoreVersionOptions {
  /** Only tell what would be restored. */
  dryRun?: boolean;
  /** The fields to restore, all by default. */
  fields?: string[];
  /** Refuse the restore if the record has another version by now. */
  baseVersion?: number;
}

export interface RestoredVersion {
  /** The newest version of the record. */
  version: number;
  restored: string[];
  skipped: SkippedVersionField[];
}

export interface DeleteOptions {
  /** Refuse the delete if the record has another version by now. */
  baseVersion?: number;
}

export interface UpdateOptions {
  /**
   * The version that the change is based on, from `getWithVersion()`. If someone
   * else has changed the record since, nothing is saved and the update fails.
   * `getVersionConflict()` tells who it was. Only for schemas with versions.
   */
  baseVersion?: number;
  /**
   * Called after the update with the new version of the record, or undefined if the
   * schema has no versions.
   */
  onVersion?: (version?: number) => void;
}

export interface VersionedRecord<T = Entity> {
  record: T;
  /** Undefined if the schema has no versions. */
  version?: number;
}

/** The change that an update with a `baseVersion` has met. */
export interface VersionConflict {
  /** 0 if the record has no version. */
  version: number;
  actor_id?: string | null;
  actor_type?: ContentVersion["actor_type"];
  created_at?: string;
}
