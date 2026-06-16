import { isRelationField } from "./helpers";
import { Realtime } from "./realtime";

import type { FastSchema } from "./fs";
import type {
  Entity,
  ListOptions,
  Pagination,
  PKType,
  SchemaDefinition,
} from "./types";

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

  update<T = unknown>(id: PKType, data: T) {
    return this._fs.request().put<T>(`/content/${this.name()}/${id}`, { data });
  }

  delete<T = unknown>(id: PKType) {
    return this._fs.request().delete<T>(`/content/${this.name()}/${id}`);
  }

  getById<T = Entity>(
    id: PKType,
    options?: Pick<ListOptions, "select" | "loadRelations" | "selectOptions">,
  ) {
    const qs = this.createContentListQuery(options);
    return this._fs
      .request()
      .get<T>(`/content/${this.name()}/${id}${qs ? "?" + qs : ""}`);
  }

  get<T = Entity>(params?: ListOptions): Promise<Pagination<T>> {
    const qs = this.createContentListQuery(params);
    return this._fs
      .request()
      .get<Pagination<T>>(`/content/${this.name()}${qs ? "?" + qs : ""}`);
  }

  createContentListQuery(params?: Partial<ListOptions>): string {
    const selectSet = new Set<string>(params?.select || []);
    const query: Record<string, string> = {};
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

    if (params?.limit) {
      query["limit"] = params.limit.toString();
    }

    if (params?.page) {
      query["page"] = params.page.toString();
    }

    if (params?.sort) {
      query["sort"] = params.sort;
    }

    if (selectSet.size > 0) {
      query["select"] = Array.from(selectSet).join(",");
    }

    if (Object.keys(params?.filter || {}).length > 0) {
      query["filter"] = JSON.stringify(params?.filter);
    }

    if (Object.keys(selectOptions).length > 0) {
      query["select_options"] = JSON.stringify(selectOptions);
    }

    return new URLSearchParams(query).toString();
  }
}
