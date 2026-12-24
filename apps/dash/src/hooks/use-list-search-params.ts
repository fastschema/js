import {
  parseAsInteger,
  parseAsJson,
  parseAsString,
  useQueryState,
  useQueryStates,
} from "nuqs";

import type { Filter } from "fastschema";

const paginationUrlKeys = {
  page: "page",
  limit: "limit",
} as const;

/**
 * URL-synced pagination (`page`/`limit`) for list routes.
 *
 * `defaultLimit` varies per route (media uses a larger page size than the
 * record lists), so it is a parameter rather than a baked-in constant — the
 * default of 10 matches the record-list routes.
 *
 * `history: "push"` keeps each pagination change as a distinct browser-history
 * entry so back/forward navigates between pages.
 */
export function usePaginationSearchParams(defaultLimit = 10) {
  return useQueryStates(
    {
      page: parseAsInteger.withDefault(1),
      limit: parseAsInteger.withDefault(defaultLimit),
    },
    {
      urlKeys: paginationUrlKeys,
      history: "push",
    },
  );
}

/**
 * URL-synced JSON `filter` param shared by every list route. Defaults to
 * `undefined` (no filter); the cast keeps the public shape `Filter` while
 * allowing an absent value.
 */
export function useFilterSearchParam() {
  return useQueryState(
    "filter",
    parseAsJson<Filter>((value) => value as Filter).withDefault(
      undefined as unknown as Filter,
    ),
  );
}

/**
 * URL-synced `sort` param in the format of the API: `field`, or `-field` for
 * descending.
 */
export function useSortSearchParam() {
  return useQueryState("sort", parseAsString);
}
