/**
 * @vitest-environment happy-dom
 */
import { act } from "react";
import { createElement, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  FastSchemaContext,
  useContentList,
  useFastSchema,
  useRelationContentPicker,
  type FastSchemaContextType,
} from "src/react";

// Minimal hook renderer (avoids pulling in @testing-library for a few hooks):
// mounts a probe component that calls the hook and records its return/throw.
function renderHook<T>(
  hook: () => T,
  wrapper?: (node: ReactNode) => ReactNode,
) {
  const result: { current?: T; error?: unknown } = {};
  const container = document.createElement("div");
  const root = createRoot(container);

  function Probe() {
    try {
      result.current = hook();
    } catch (error) {
      result.error = error;
    }
    return null;
  }

  act(() => {
    const node = createElement(Probe);
    root.render(wrapper ? wrapper(node) : node);
  });

  return { result, unmount: () => act(() => root.unmount()) };
}

describe("useFastSchema", () => {
  const mounted: Array<() => void> = [];
  afterEach(() => {
    while (mounted.length) mounted.pop()?.();
  });

  it("throws when used outside a provider", () => {
    const { result, unmount } = renderHook(() => useFastSchema());
    mounted.push(unmount);
    expect(result.error).toBeInstanceOf(Error);
    expect((result.error as Error).message).toMatch(/FastSchemaProvider/);
  });

  it("returns the context value when wrapped in a provider", () => {
    const ctx = {
      fastschema: {} as FastSchemaContextType["fastschema"],
      setAuthUser: () => undefined,
    };
    const { result, unmount } = renderHook(
      () => useFastSchema(),
      (node) => createElement(FastSchemaContext.Provider, { value: ctx }, node),
    );
    mounted.push(unmount);
    expect(result.error).toBeUndefined();
    expect(result.current).toBe(ctx);
  });
});

describe("useContentList", () => {
  const mounted: Array<() => void> = [];
  afterEach(() => {
    while (mounted.length) mounted.pop()?.();
  });

  it("starts idle and exposes a reFetch handle when dummy short-circuits fetching", () => {
    const ctx = {
      fastschema: {} as FastSchemaContextType["fastschema"],
      setAuthUser: () => undefined,
    };
    const { result, unmount } = renderHook(
      () => useContentList({ schemaName: "post", dummy: true }),
      (node) => createElement(FastSchemaContext.Provider, { value: ctx }, node),
    );
    mounted.push(unmount);

    expect(result.error).toBeUndefined();
    expect(result.current?.result).toBeUndefined();
    expect(typeof result.current?.reFetch).toBe("function");
  });

  it("reports a refused request and recovers on reFetch", async () => {
    const get = vi
      .fn()
      .mockRejectedValueOnce(new Error("Forbidden"))
      .mockResolvedValueOnce({ total: 0, items: [] });
    const ctx = {
      fastschema: {
        schema: () => ({ get, definition: () => ({ fields: [] }) }),
      } as unknown as FastSchemaContextType["fastschema"],
      setAuthUser: () => undefined,
    };
    const { result, unmount } = renderHook(
      () => useContentList({ schemaName: "post" }),
      (node) => createElement(FastSchemaContext.Provider, { value: ctx }, node),
    );
    mounted.push(unmount);
    await act(async () => undefined);
    expect(result.current?.error?.message).toBe("Forbidden");
    expect(result.current?.isLoading).toBe(false);
    expect(result.current?.isFetching).toBe(false);

    await act(async () => result.current?.reFetch());
    expect(result.current?.error).toBeUndefined();
    expect(result.current?.result?.items).toEqual([]);
  });
});

describe("useRelationContentPicker", () => {
  const relationField = {
    type: "relation",
    name: "tags",
    relation: { type: "m2m", schema: "tag" },
  } as never;

  it("lets the caller send the change of the record", async () => {
    const update = vi.fn(async () => ({}));
    const updateRecord = vi.fn(async () => ({}));
    const schema = () => ({ update, definition: () => ({}) });
    const render = (extra: object) =>
      renderHook(
        () =>
          useRelationContentPicker({
            schemaName: "post",
            relationField,
            pkValue: "p1",
            availableRecordsFilter: {},
            connectedRecordsFilter: {},
            ...extra,
          }),
        (node) =>
          createElement(
            FastSchemaContext.Provider,
            {
              value: {
                fastschema: { schema } as never,
                setAuthUser: () => undefined,
              },
            },
            node,
          ),
      );
    const data = { tags: { $add: [{ id: "t1" }] } };

    const direct = render({});
    await act(async () =>
      direct.result.current?.updateRelation("$add", [{ id: "t1", name: "x" }]),
    );
    expect(update).toHaveBeenCalledWith("p1", data);

    let finish = () => {};
    updateRecord.mockReturnValueOnce(
      new Promise((resolve) => {
        finish = () => resolve({});
      }),
    );
    const own = render({ updateRecord });
    act(() => {
      void own.result.current?.updateRelation("$add", [{ id: "t1" }]);
    });
    expect(updateRecord).toHaveBeenCalledWith(data);
    expect(own.result.current?.pendingOperation).toBe("$add");
    await act(async () => finish());
    expect(own.result.current?.pendingOperation).toBeNull();
    expect(update).toHaveBeenCalledOnce();
    direct.unmount();
    own.unmount();
  });
});
