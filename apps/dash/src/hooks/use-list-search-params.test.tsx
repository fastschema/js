import { renderHook } from "@testing-library/react";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import { describe, expect, test } from "vitest";

import {
  useFilterSearchParam,
  usePaginationSearchParams,
} from "./use-list-search-params";

import type { ReactNode } from "react";

function withSearch(search: string) {
  return function SearchWrapper({ children }: { children: ReactNode }) {
    return (
      <NuqsTestingAdapter searchParams={search}>{children}</NuqsTestingAdapter>
    );
  };
}

describe("usePaginationSearchParams", () => {
  test("defaults page to 1 and limit to 10", () => {
    const { result } = renderHook(() => usePaginationSearchParams(), {
      wrapper: withSearch(""),
    });
    const [pagination] = result.current;
    expect(pagination).toEqual({ page: 1, limit: 10 });
  });

  test("honours a custom default limit when the url omits it", () => {
    const { result } = renderHook(() => usePaginationSearchParams(20), {
      wrapper: withSearch(""),
    });
    const [pagination] = result.current;
    expect(pagination.limit).toBe(20);
  });

  test("reads page and limit from the url over the defaults", () => {
    const { result } = renderHook(() => usePaginationSearchParams(20), {
      wrapper: withSearch("?page=3&limit=50"),
    });
    const [pagination] = result.current;
    expect(pagination).toEqual({ page: 3, limit: 50 });
  });
});

describe("useFilterSearchParam", () => {
  test("defaults to no filter", () => {
    const { result } = renderHook(() => useFilterSearchParam(), {
      wrapper: withSearch(""),
    });
    const [filter] = result.current;
    // nuqs yields null (not the cast `undefined` default) when the param is
    // absent; the list routes normalise this with `filter ?? undefined`.
    expect(filter).toBeNull();
  });

  test("parses a JSON filter from the url", () => {
    const filter = { field: "name", value: "alice" };
    const { result } = renderHook(() => useFilterSearchParam(), {
      wrapper: withSearch(`?filter=${encodeURIComponent(JSON.stringify(filter))}`),
    });
    const [parsed] = result.current;
    expect(parsed).toEqual(filter);
  });
});
