import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, test, vi } from "vitest";

import { initializeFieldRenderers } from "./fields-v2/init";
import { ContentForm } from "./form";
import { useContentFormHandleStore } from "./use-content-form-handle";

import type { Entity, SchemaDefinition } from "fastschema";

const save = vi.hoisted(() => vi.fn());

vi.mock("fastschema/react", async (importOriginal) => {
  const fastschema = { saveSchemaContent: save, file: () => ({}) };
  return {
    ...(await importOriginal<object>()),
    useFastSchema: () => ({ fastschema }),
    // The file picker of the editor toolbar asks for its files on mount.
    useContentList: () => ({ isLoading: false, reFetch: () => {} }),
  };
});
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const field = (type: string, name: string, extra: object = {}) => ({
  type,
  name,
  label: name,
  optional: true,
  ...extra,
});

const schemaDef = {
  name: "post",
  namespace: "posts",
  fields: [
    field("uuid", "id", { immutable: true }),
    field("string", "title"),
    field("text", "body"),
    field("float64", "ratio"),
    field("json", "meta"),
  ],
} as unknown as SchemaDefinition;

const handle = () => useContentFormHandleStore.getState().handle;
const settle = () => act(() => new Promise((r) => setTimeout(r, 60)));
const input = (name: string) =>
  document.querySelector(`[name="${name}"]`) as HTMLInputElement;
const type = (name: string, value: string) =>
  fireEvent.change(input(name), { target: { value } });
const editor = () => document.querySelector(".ProseMirror") as HTMLElement;
const submit = () =>
  fireEvent.submit(document.querySelector("form") as HTMLFormElement);

const open = async (record: Entity) => {
  const view = render(
    <ContentForm
      schemaDefinition={schemaDef}
      initialData={record}
    />,
  );
  await waitFor(() => expect(editor()).not.toBeNull());
  await settle();
  return view;
};

beforeAll(() => {
  initializeFieldRenderers();
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Range.prototype.getClientRects ??= () => [] as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect ??= () => new DOMRect();
  document.elementFromPoint ??= () => null;
});

beforeEach(() => {
  save.mockReset().mockImplementation((_def, data) => Promise.resolve(data));
});

describe("ContentForm on an existing record", () => {
  test.each(["line one\nline two & more", "<h2>Title</h2>", "<ul><li>a</li></ul>"])(
    "does not rewrite the text %j when it is opened",
    async (body) => {
      await open({ id: "a", title: "One", body });
      expect(handle()?.isDirty).toBe(false);
      // A click into the editor is not an edit either.
      act(() => editor().focus());
      await settle();
      expect(handle()?.isDirty).toBe(false);
      type("title", "Two");
      submit();
      await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
      expect(save.mock.calls[0][1].body ?? body).toBe(body);
    },
  );

  test("keeps the line breaks of plain text when it is edited", async () => {
    await open({ id: "a", title: "One", body: "one\ntwo\n\nthree" });
    const html = editor().innerHTML;
    expect(html).toMatch(/one<br[^>]*>two<\/p><p[^>]*>three<\/p>/);
  });
});
