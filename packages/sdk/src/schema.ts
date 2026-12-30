import { buildContentListQueryParams } from "./content-list-query";
import { isRelationField } from "./helpers";
import { Realtime } from "./realtime";
import { ContentVersions, readVersion, withBaseVersion } from "./versions";

import type { FastSchema } from "./fs";
import type {
  Entity,
  Filter,
  ListOptions,
  Pagination,
  PKType,
  RestoreVersionOptions,
  SchemaDefinition,
  DeleteOptions,
  UpdateOptions,
  VersionedRecord,
} from "./types";

type DetailOptions = Pick<
  ListOptions,
  "select" | "loadRelations" | "selectOptions"
>;

export class Schema extends Realtime {
  constructor(
    protected _fs: FastSchema,
    protected _definition: SchemaDefinition,
  ) {
    super(_fs, _definition);
  }

  definition = () => this._definition;

  name = () => this._definition.name;

  namespace = () => this._definition.namespace;

  labelField = () => this._definition.label_field;

  fields = () => this._definition.fields;

  disableTimestamp = () => !!this._definition.disable_timestamp;

  isSystemSchema = () => !!this._definition.is_system_schema;

  isJunctionSchema = () => !!this._definition.is_junction_schema;

  create<T = unknown>(data: T) {
    return this._fs.request().post<T>(`/content/${this.name()}`, { data });
  }

  async update<T = unknown>(
    id: PKType,
    data: T,
    options: UpdateOptions = {},
  ): Promise<T> {
    const path = withBaseVersion(
      `/content/${this.name()}/${id}`,
      options.baseVersion,
    );
    const { record, version } = await readVersion((init) =>
      this._fs.request().put<T>(path, { data, ...init }),
    );
    options.onVersion?.(version);
    return record;
  }

  delete<T = unknown>(id: PKType, options: DeleteOptions = {}) {
    return this._fs
      .request()
      .delete<T>(
        withBaseVersion(`/content/${this.name()}/${id}`, options.baseVersion),
      );
  }

  /**
   * Deletes every record matching `filter` and resolves with how many rows the
   * server actually removed. The server takes a filter, not a list of ids, so a
   * caller deleting a specific selection must encode those primary keys in the
   * filter itself.
   */
  bulkDelete(filter: Filter): Promise<number> {
    const query = new URLSearchParams({
      filter: JSON.stringify(filter),
    }).toString();
    return this._fs
      .request()
      .delete<number>(`/content/${this.name()}/delete?${query}`);
  }

  getById<T = Entity>(id: PKType, options?: DetailOptions) {
    return this._fs.request().get<T>(this.detailPath(id, options));
  }

  /**
   * Loads a record with the number of its newest version, which `update()` accepts
   * as `baseVersion`.
   */
  getWithVersion<T = Entity>(
    id: PKType,
    options?: DetailOptions,
  ): Promise<VersionedRecord<T>> {
    const path = this.detailPath(id, options);
    return readVersion((init) => this._fs.request().get<T>(path, init));
  }

  private detailPath(id: PKType, options?: DetailOptions) {
    const qs = this.createContentListQuery(options);
    return `/content/${this.name()}/${id}${qs ? "?" + qs : ""}`;
  }

  private history = () => new ContentVersions(this._fs.request(), this.name());

  /** Whether the server keeps the versions of the records. */
  hasVersions = () => !!this._definition.versions;

  /** Lists the versions of a record without their data, the newest first. */
  versions(id: PKType, options?: { page?: number; limit?: number }) {
    return this.history().list(id, options);
  }

  /** Loads a version with its data. */
  version(id: PKType, number: number) {
    return this.history().get(id, number);
  }

  /** Returns what has changed from a version to another one, or to the record. */
  compareVersions(
    id: PKType,
    number: number,
    compare: number | "current" = "current",
  ) {
    return this.history().compare(id, number, compare);
  }

  /**
   * Updates a record with the values of a version. With `dryRun`, nothing is
   * changed. The answer has the fields that cannot be restored.
   */
  restore(id: PKType, number: number, options?: RestoreVersionOptions) {
    return this.history().restore(id, number, options);
  }

  /** Deletes all versions of a record but the newest. Only for root users. */
  deleteVersions(id: PKType) {
    return this.history().delete(id);
  }

  get<T = Entity>(params?: ListOptions): Promise<Pagination<T>> {
    const qs = this.createContentListQuery(params);
    return this._fs
      .request()
      .get<Pagination<T>>(`/content/${this.name()}${qs ? "?" + qs : ""}`);
  }

  createContentListQuery(params?: Partial<ListOptions>): string {
    const selectSet = new Set<string>(params?.select || []);
    const loadRelations = params?.loadRelations;
    const selectOptions = params?.selectOptions || {};

    if (loadRelations) {
      for (const field of this._definition.fields) {
        const select =
          loadRelations === true || loadRelations.includes(field.name);

        if (select && isRelationField(field)) {
          const { selectableCols } = this._fs.relationInfo(field);
          for (const col of selectableCols) {
            selectSet.add(col);
          }

          selectOptions[field.name] = selectOptions[field.name] || {};
          selectOptions[field.name].limit =
            selectOptions[field.name].limit ?? 3;
        }
      }

      if (Array.isArray(loadRelations)) {
        for (const relationName of loadRelations) {
          if (
            !this._definition.fields.some(
              (f) => f.name === relationName && f.type === "relation",
            )
          ) {
            throw new Error(
              `Relation field "${relationName}" not found in schema "${this.name()}"`,
            );
          }
        }
      }
    }

    const query = buildContentListQueryParams(params, selectSet, selectOptions);
    return new URLSearchParams(query).toString();
  }
}
