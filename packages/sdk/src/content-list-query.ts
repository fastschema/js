import type { ListOptions } from "./types";

/**
 * Build the shared content-list query params (limit/page/sort/select/filter/
 * select_options). Both the standalone `getContentListQuery` helper and
 * `Schema.createContentListQuery` build on this so the encoding stays identical;
 * the schema variant additionally layers relation-loading on top.
 *
 * `select` accepts a pre-collected set so callers that derive extra columns
 * (e.g. relation loading) can merge into it before encoding.
 *
 * Internal: not part of the published entry surface.
 */
export const buildContentListQueryParams = (
  params?: Partial<ListOptions>,
  selectSet: Set<string> = new Set<string>(params?.select || []),
  selectOptions: ListOptions["selectOptions"] = params?.selectOptions,
): Record<string, string> => {
  const query: Record<string, string> = {};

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

  if (selectOptions && Object.keys(selectOptions).length > 0) {
    query["select_options"] = JSON.stringify(selectOptions);
  }

  return query;
};
