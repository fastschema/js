import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, test, vi } from "vitest";

import { ContentFormActions } from "./content-form-actions";
import { initializeFieldRenderers } from "./fields-v2/init";
import { ContentForm } from "./form";
import { useContentFormHandleStore } from "./use-content-form-handle";

import type { Entity, SchemaDefinition } from "fastschema";

const save = vi.hoisted(() => vi.fn());
const contentList = vi.hoisted(() => vi.fn());

vi.mock("fastschema/react", async (importOriginal) => {
  const fastschema = { saveSchemaContent: save, file: () => ({}) };
  return {
    ...(await importOriginal<object>()),
    useFastSchema: () => ({ fastschema }),
    useContentList: contentList,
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
    field("int64", "big"),
    field("uuid", "ref"),
    field("time", "starts"),
    field("enum", "status", {
      enums: [
        { value: "draft", label: "Draft" },
        { value: "live", label: "Live" },
      ],
    }),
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

beforeAll(async () => {
  // The editor field loads this on demand, which takes seconds on a busy machine.
  await import("@/components/fsui/fseditor");
  initializeFieldRenderers();
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Range.prototype.getClientRects ??= () => [] as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect ??= () => new DOMRect();
  document.elementFromPoint ??= () => null;
  Element.prototype.scrollIntoView ??= () => {};
});

beforeEach(() => {
  contentList
    .mockReset()
    .mockReturnValue({ isLoading: false, reFetch: () => {} });
  save.mockReset().mockImplementation((_def, data) => Promise.resolve(data));
});

describe("ContentForm on an existing record", () => {
  test.each([
    "line one\nline two & more",
    "<h2>Title</h2>",
    "<ul><li>a</li></ul>",
  ])("does not rewrite the text %j when it is opened", async (body) => {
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
  });

  test("keeps the line breaks of plain text when it is edited", async () => {
    await open({ id: "a", title: "One", body: "one\ntwo\n\nthree" });
    const html = editor().innerHTML;
    expect(html).toMatch(/one<br[^>]*>two<\/p><p[^>]*>three<\/p>/);
  });

  test("sends only the primary key and the changed fields", async () => {
    await open({ id: "a", title: "One", ratio: 0, meta: { a: 1 } });
    type("title", "Two");
    submit();
    await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save.mock.calls[0][1]).toEqual({ id: "a", title: "Two" });
  });

  test("keeps the saved values after a save and compares the next edit to them", async () => {
    await open({ id: "a", title: "One", ratio: 1 });
    type("title", "Two");
    submit();
    await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    await settle();
    expect(input("title").value).toBe("Two");
    expect(handle()?.isDirty).toBe(false);

    type("ratio", "2");
    submit();
    await waitFor(() => expect(save).toHaveBeenCalledTimes(2));
    expect(save.mock.calls[1][1]).toEqual({ id: "a", ratio: 2 });
  });

  test("shows a record that was loaded again", async () => {
    const view = await open({ id: "a", title: "One", meta: { a: 1 } });
    view.rerender(
      <ContentForm
        schemaDefinition={schemaDef}
        initialData={{ id: "a", title: "Newer", meta: { a: 2 } }}
      />,
    );
    await settle();
    expect(input("title").value).toBe("Newer");
    expect(handle()?.isDirty).toBe(false);
  });

  test("keeps an unsaved edit when the record is loaded again", async () => {
    const view = await open({ id: "a", title: "One" });
    type("title", "Mine");
    view.rerender(
      <ContentForm
        schemaDefinition={schemaDef}
        initialData={{ id: "a", title: "Newer" }}
      />,
    );
    await settle();
    expect(input("title").value).toBe("Mine");
    expect(handle()?.isDirty).toBe(true);
  });

  test("discard returns every field to the loaded value, also on screen", async () => {
    await open({ id: "a", title: "One", body: "<p>Text</p>", meta: { a: 1 } });
    type("title", "Two");
    fireEvent.change(screen.getByDisplayValue(/"a": 1/), {
      target: { value: '{"a": 2}' },
    });
    act(() => handle()?.reset());
    await settle();
    expect(input("title").value).toBe("One");
    expect(screen.getByDisplayValue(/"a": 1/)).toBeTruthy();
    expect(editor().textContent).toBe("Text");
    expect(handle()?.isDirty).toBe(false);
  });

  test("shows a JSON value that was loaded again", async () => {
    const view = await open({ id: "a", title: "One", meta: { a: 1 } });
    view.rerender(
      <ContentForm
        schemaDefinition={schemaDef}
        initialData={{ id: "a", title: "One", meta: { a: 2 } }}
      />,
    );
    await settle();
    expect(screen.getByDisplayValue(/"a": 2/)).toBeTruthy();
  });

  test("clears a number and accepts a new one", async () => {
    await open({ id: "a", title: "One", ratio: 0.1 });
    type("ratio", "");
    expect(input("ratio").value).toBe("");
    type("ratio", "1.05");
    expect(input("ratio").value).toBe("1.05");
    type("ratio", "");
    submit();
    await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save.mock.calls[0][1]).toEqual({ id: "a", ratio: null });
  });

  test("locks a number that is too large and still saves the rest", async () => {
    await open({
      id: "a",
      title: "One",
      big: Number("9007199254740993"),
      meta: { list: [Number("9007199254740993")] },
    });
    expect(input("big").readOnly).toBe(true);
    expect(input("meta").readOnly).toBe(true);
    expect(screen.getAllByText(/too large to be shown exactly/)).toHaveLength(
      2,
    );
    type("title", "Two");
    expect(handle()?.canSubmit).toBe(true);
    submit();
    await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save.mock.calls[0][1]).toEqual({ id: "a", title: "Two" });
  });

  test("does not save JSON text that is not valid", async () => {
    await open({ id: "a", title: "One", meta: { a: 1 } });
    fireEvent.change(input("meta"), { target: { value: "{" } });
    submit();
    await settle();
    expect(save).not.toHaveBeenCalled();
    expect(screen.getByText("Invalid JSON format")).toBeTruthy();
    expect(input("meta").value).toBe("{");
  });

  test("shows and saves a JSON value that is a string", async () => {
    await open({ id: "a", title: "One", meta: "text" });
    expect(input("meta").value).toBe('"text"');
    fireEvent.change(input("meta"), { target: { value: '"other"' } });
    submit();
    await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save.mock.calls[0][1]).toEqual({ id: "a", meta: "other" });
  });

  test("saves an emptied UUID as no value", async () => {
    await open({ id: "a", ref: "6f1d3c1e-8a0b-4c56-9d0e-0a4a5f2b7c11" });
    type("ref", "");
    submit();
    await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save.mock.calls[0][1]).toEqual({ id: "a", ref: null });
  });

  test("clears an optional choice", async () => {
    await open({ id: "a", title: "One", status: "draft" });
    fireEvent.keyDown(document.getElementById("status") as HTMLElement, {
      key: "Enter",
    });
    fireEvent.keyDown(screen.getByRole("option", { name: "None" }), {
      key: "Enter",
    });
    submit();
    await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save.mock.calls[0][1]).toEqual({ id: "a", status: null });
  });

  test("names a field that needs attention, and a click on it goes there", async () => {
    await open({ id: "a", title: "One", ref: "not a UUID", status: "gone" });
    type("title", "Two");
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toContain("2 fields need attention: ref (");
    expect(input("ref").getAttribute("aria-invalid")).toBe("false");
    fireEvent.click(within(alert).getByRole("button", { name: "ref" }));
    expect(document.activeElement).toBe(input("ref"));
    expect(input("ref").getAttribute("aria-invalid")).toBe("true");
  });

  test("a click on Update with an error marks the field and moves the focus", async () => {
    render(<ContentFormActions isEditing />);
    await open({ id: "a", title: "One", ref: "not a UUID" });
    type("title", "Two");
    const button = screen.getByRole("button", { name: "Update" });
    expect(button).toHaveProperty("disabled", false);
    submit();
    await waitFor(() => expect(document.activeElement).toBe(input("ref")));
    expect(save).not.toHaveBeenCalled();
    const [error] = (input("ref").getAttribute("aria-describedby") ?? "")
      .split(" ")
      .slice(-1);
    expect(document.getElementById(error)?.textContent).toContain(
      "Invalid UUID format",
    );
  });

  test("does not load files for a file picker that is closed", async () => {
    await open({ id: "a", title: "One", body: "<p>Text</p>" });
    expect(contentList).not.toHaveBeenCalled();
  });

  test("gives the rich text editor the name of its field", async () => {
    await open({ id: "a", title: "One", body: "<p>Text</p>" });
    expect(screen.getByRole("textbox", { name: "body" })).toBe(editor());
  });

  test("keeps the seconds of a time that has them", async () => {
    const start = new Date(2026, 0, 2, 23, 15, 42, 123);
    await open({ id: "a", title: "One", starts: start.toISOString() });
    const time = screen.getByLabelText("starts, time") as HTMLInputElement;
    expect(time.value).toBe("23:15:42");
    expect(screen.getByText(/^Your time zone: /)).toBeTruthy();
    fireEvent.change(time, { target: { value: "10:20:42" } });
    submit();
    await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save.mock.calls[0][1].starts).toBe(
      new Date(2026, 0, 2, 10, 20, 42, 0).toISOString(),
    );
  });

  test("shows no seconds when the time has none", async () => {
    const start = new Date(2026, 0, 2, 23, 15);
    await open({ id: "a", title: "One", starts: start.toISOString() });
    expect(screen.getByLabelText("starts, time")).toHaveProperty(
      "value",
      "23:15",
    );
  });
});

describe("ContentForm on a new record", () => {
  const required = {
    ...schemaDef,
    fields: [
      field("string", "title", { optional: false }),
      field("string", "slug", { optional: false }),
    ],
  } as unknown as SchemaDefinition;

  test("asks for the required fields only after the first try", async () => {
    render(<ContentForm schemaDefinition={required} />);
    type("title", "One");
    expect(screen.queryByRole("alert")).toBeNull();
    type("title", "");
    submit();
    await waitFor(() => expect(document.activeElement).toBe(input("title")));
    expect(
      screen.getByText(/2 fields need attention/).closest("[role=alert]")
        ?.textContent,
    ).toMatch(/title .*, slug /);
    expect(input("slug").getAttribute("aria-required")).toBe("true");
  });

  test("leaves no room for a column without fields", () => {
    render(<ContentForm schemaDefinition={required} />);
    expect(screen.queryByText("No fields in this zone")).toBeNull();
    expect(document.querySelector("[class*='grid-cols']")).toBeNull();
  });

  test("the calendar opens at the date and reaches later years", async () => {
    await open({ id: "1", title: "One", starts: "2031-05-15T12:00:00Z" });
    fireEvent.click(document.querySelector("#starts") as HTMLElement);
    expect(screen.getByRole("dialog", { name: "Select date" })).toBeTruthy();
    expect(screen.getByRole("grid", { name: "May 2031" })).toBeTruthy();
    const next = screen.getByRole("button", { name: /next month/i });
    expect(next.getAttribute("aria-disabled")).not.toBe("true");
  });
});
