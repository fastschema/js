import type { Entity } from "./app";


export interface ListOptions {
  filter?: Filter;
  page?: number;
  limit?: number;
  sort?: string;
  select?: string;
}

export type FilterOperator =
  | "$eq"
  | "$neq"
  | "$gt"
  | "$gte"
  | "$lt"
  | "$lte"
  | "$notlike"
  | "$contains"
  | "$notcontains"
  | "$containsfold"
  | "$notcontainsfold"
  | "$like"
  | "$in"
  | "$nin"
  | "$null";

export type FilterValue =
  | string
  | number
  | boolean
  | null
  | string[]
  | number[]
  | boolean[]
  | null[];

export type FilterFieldsObject = Record<
  string,
  FilterObject | FilterValue | Filter[]
>;

export interface FilterAndOr {
  $or?: Filter[];
  $and?: Filter[];
}

export type FilterMixedFieldsAndOr = FilterFieldsObject & FilterAndOr;

export type Filter = FilterMixedFieldsAndOr | FilterFieldsObject;

export type FilterObject = Partial<Record<FilterOperator, FilterValue>>;

export interface PaginationMeta {
  total: number;
  per_page: number;
  current_page: number;
  last_page: number;
}

export interface Pagination<T = Entity> extends PaginationMeta {
  items: T[];
}

export type RelationContentArrayUpdate = {
  $add?: { id: number }[];
  $clear?: { id: number }[];
}

export type RelationContentArrayCreate = { id: number }[];

export type RelationContentUpdate = RelationContentArrayUpdate | RelationContentArrayCreate | Entity | null;
