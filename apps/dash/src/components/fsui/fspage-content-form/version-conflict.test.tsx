import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { FsRequestError } from "fastschema";
import { beforeAll, beforeEach, describe, expect, test, vi } from "vitest";

import { initializeFieldRenderers } from "./fields-v2/init";
import { ContentForm } from "./form";

import type { ContentFormProps } from "./form";
import type { SchemaDefinition, UpdateOptions } from "fastschema";

const mocks = vi.hoisted(() => ({
  save: vi.fn(),
  compare: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("fastschema/react", async (importOriginal) => {
  const fastschema = {
    saveSchemaContent: mocks.save,
    file: () => ({}),
    schema: () => ({ compareVersions: mocks.compare }),
  };
  return {
    ...(await importOriginal<object>()),
    useFastSchema: () => ({ fastschema }),
  };
});
vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: mocks.toastError },
}));

const field = (type: string, name: string, label: string) => ({
  type,
  name,
  label,
  optional: true,
});
const schemaDef = {
  name: "post",
  namespace: "posts",
  fields: [field("uuid", "id", "ID"), field("string", "title", "Title")],
} as unknown as SchemaDefinition;

const conflict = (version: number) =>
  new FsRequestError("changed", 409, undefined, {
    code: "version_conflict",
    data: {
      version,
      actor_id: "u1",
      actor_type: "user",
      created_at: "2026-01-02T03:04:05Z",
    },
  });

const form = (props: Partial<ContentFormProps> = {}) => (
  <ContentForm
    schemaDefinition={schemaDef}
    initialData={{ id: "p1", title: "One" }}
    baseVersion={3}
    {...props}
  />
);
const title = () => document.querySelector("#title") as HTMLInputElement;
const type = (value: string) =>
  fireEvent.change(title(), { target: { value } });
const submit = () =>
  act(async () => {
    fireEvent.submit(document.querySelector("form") as HTMLFormElement);
  });
const sent = () =>
  mocks.save.mock.calls.map(
    (call) => (call[2] as UpdateOptions | undefined)?.baseVersion,
  );
const button = (name: string) => screen.getByRole("button", { name });

beforeAll(() => {
  initializeFieldRenderers();
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});
beforeEach(() => {
  vi.clearAllMocks();
  let version = 3;
  mocks.save.mockImplementation(
    async (_: unknown, data: object, options?: UpdateOptions) => {
      options?.onVersion?.(++version);
      return data;
    },
  );
});

describe("a record with versions", () => {
  test("a save is based on the version of the last save", async () => {
    render(form());
    type("Two");
    await submit();
    type("Three");
    await submit();
    expect(sent()).toEqual([3, 4]);
  });

  test("a schema without versions sends no version", async () => {
    render(form({ baseVersion: undefined }));
    type("Two");
    await submit();
    expect(mocks.save.mock.calls[0][2]).toBeUndefined();
  });

  test("unsaved edits stay based on the version they started from", async () => {
    const { rerender } = render(form());
    type("Mine");
    rerender(
      form({ initialData: { id: "p1", title: "Theirs" }, baseVersion: 4 }),
    );
    await submit();
    expect(sent()).toEqual([3]);
    expect(title().value).toBe("Mine");
  });

  test("a form without edits takes the version of the new data", async () => {
    const { rerender } = render(form());
    rerender(
      form({ initialData: { id: "p1", title: "Theirs" }, baseVersion: 4 }),
    );
    await waitFor(() => expect(title().value).toBe("Theirs"));
    type("Mine");
    await submit();
    expect(sent()).toEqual([4]);
  });
});

describe("a record that someone else has changed", () => {
  test("keeps the edits and tells who it was", async () => {
    mocks.save.mockRejectedValueOnce(conflict(5));
    render(form({ renderActor: (actor) => `user ${actor.actor_id}` }));
    type("Mine");
    await submit();

    expect(screen.getByRole("dialog").textContent).toContain("user u1");
    expect(mocks.toastError).not.toHaveBeenCalled();
    fireEvent.click(button("Keep editing"));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(title().value).toBe("Mine");
    await waitFor(() => expect(mocks.save).toHaveBeenCalledTimes(1));
  });

  test("shows the changes of the others", async () => {
    mocks.save.mockRejectedValueOnce(conflict(5));
    mocks.compare.mockResolvedValue({
      changes: { title: { old: "One", new: "Theirs" } },
      changed: ["title"],
    });
    render(form());
    type("Mine");
    await submit();
    fireEvent.click(button("View their changes"));
    const list = await screen.findByRole("list", { name: "Changes" });
    expect(list.textContent).toContain("Theirs");
    expect(mocks.compare).toHaveBeenCalledWith("p1", 3, 5);
  });

  test("overwrites only the version that was shown", async () => {
    mocks.save
      .mockRejectedValueOnce(conflict(5))
      .mockRejectedValueOnce(conflict(6));
    render(form());
    type("Mine");
    await submit();
    await act(async () => fireEvent.click(button("Overwrite")));
    await waitFor(() => expect(sent()).toEqual([3, 5]));
    await screen.findByRole("dialog");
    await act(async () => fireEvent.click(button("Overwrite")));
    await waitFor(() => expect(sent()).toEqual([3, 5, 6]));
    expect(mocks.save.mock.calls[2][1]).toEqual({ id: "p1", title: "Mine" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("discards the edits and loads the record again", async () => {
    mocks.save.mockRejectedValueOnce(conflict(5));
    const onReload = vi.fn();
    render(form({ onReload }));
    type("Mine");
    await submit();
    await act(async () => fireEvent.click(button("Discard mine")));
    expect(onReload).toHaveBeenCalledOnce();
    expect(title().value).toBe("One");
  });
});
