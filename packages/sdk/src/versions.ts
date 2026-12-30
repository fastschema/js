import { FsRequestError } from "./request";

import type { FsRequestInit, IRequest } from "./request";
import type {
  ContentVersionChanges,
  ContentVersionData,
  ContentVersionList,
  PKType,
  RestoredVersion,
  RestoreVersionOptions,
  VersionConflict,
} from "./types";

const VERSION_HEADER = "X-Content-Version";

/** Reads the version of a record, which is only in a header of the answer. */
export const readVersion = async <T>(
  send: (init: FsRequestInit) => Promise<T>,
): Promise<{ record: T; version?: number }> => {
  let header: string | null = null;
  const record = await send({
    onResponse: (response) => {
      header = response.headers.get(VERSION_HEADER);
    },
  });

  return header === null ? { record } : { record, version: Number(header) };
};

const withQuery = (path: string, values: Record<string, unknown>) => {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(values)) {
    if (value !== undefined) query.set(name, String(value));
  }

  return query.size > 0 ? `${path}?${query.toString()}` : path;
};

export const withBaseVersion = (path: string, baseVersion?: number) =>
  withQuery(path, { base_version: baseVersion });

/** The history of the records of a schema. */
export class ContentVersions {
  constructor(
    private request: IRequest,
    private schemaName: string,
  ) {}

  private path = (id: PKType) => `/content/${this.schemaName}/${id}/versions`;

  list(id: PKType, options: { page?: number; limit?: number } = {}) {
    const { page, limit } = options;
    return this.request.get<ContentVersionList>(
      withQuery(this.path(id), { page, limit }),
    );
  }

  get(id: PKType, number: number) {
    return this.request.get<ContentVersionData>(`${this.path(id)}/${number}`);
  }

  compare(id: PKType, number: number, compare: number | "current") {
    return this.request.get<ContentVersionChanges>(
      withQuery(`${this.path(id)}/${number}`, { compare }),
    );
  }

  restore(id: PKType, number: number, options: RestoreVersionOptions = {}) {
    return this.request.post<RestoredVersion>(
      withQuery(`${this.path(id)}/${number}/restore`, {
        dry_run: options.dryRun || undefined,
        fields: options.fields?.join(","),
        base_version: options.baseVersion,
      }),
    );
  }

  delete(id: PKType) {
    return this.request.delete<{ deleted: number }>(this.path(id));
  }
}

/**
 * Returns who has changed the record, if an update or a restore failed because the
 * record has another version than its `baseVersion`.
 */
export const getVersionConflict = (
  error: unknown,
): VersionConflict | undefined =>
  error instanceof FsRequestError && error.code === "version_conflict"
    ? (error.data as VersionConflict)
    : undefined;
