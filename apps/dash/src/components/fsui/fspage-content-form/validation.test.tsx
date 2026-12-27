import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { FsRequestError } from "fastschema";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { initializeFieldRenderers } from "./fields-v2/init";
import { ContentForm } from "./form";

import type { Entity, SchemaDefinition } from "fastschema";

const save = vi.hoisted(() => vi.fn());

vi.mock("fastschema/react", async (importOriginal) => {
  const fastschema = { saveSchemaContent: save };
  return {
    ...(await importOriginal<object>()),
    useFastSchema: () => ({ fastschema }),
  };
});
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const schemaDef = {
  name: "post",
  namespace: "posts",
  fields: [
    {
      type: "string",
      name: "title",
      label: "Title",
      validation: { max_length: 5 },
    },
    {
      type: "string",
      name: "code",
      label: "Code",
      optional: true,
      // JavaScript does not know the flag at the start.
      validation: { pattern: "(?i)^a+$", min_length: 2 },
    },
    {
      type: "int",
      name: "price",
      label: "Price",
      optional: true,
      validation: { min: 0 },
    },
  ],
} as unknown as SchemaDefinition;

const input = (name: string) =>
  document.querySelector(`[name="${name}"]`) as HTMLInputElement;
const type = (name: string, value: string) =>
  fireEvent.change(input(name), { target: { value } });
const submit = () =>
  fireEvent.submit(document.querySelector("form") as HTMLFormElement);
const errorOf = (name: string) =>
  document.querySelector(`#${name}-error`)?.textContent;
const open = (record?: Entity) =>
  render(
    <ContentForm
      schemaDefinition={schemaDef}
      initialData={record}
    />,
  );
const refuse = (...fields: { field: string; message: string }[]) =>
  save.mockRejectedValueOnce(
    new FsRequestError("Refused", 422, undefined, {
      code: "VALIDATION_FAILED",
      data: { fields },
    }),
  );

beforeEach(() => {
  initializeFieldRenderers();
  save.mockReset().mockImplementation((_def, data) => Promise.resolve(data));
});
afterEach(cleanup);

test("shows the broken rules at their inputs and sends the corrected values", async () => {
  open();
  type("title", "Too long");
  type("code", "a");
  type("price", "-1");
  submit();
  await waitFor(() =>
    expect(errorOf("title")).toBe("Title must have at most 5 characters"),
  );
  expect(errorOf("code")).toBe("Code must have at least 2 characters");
  expect(errorOf("price")).toBe("Price must be at least 0");
  await waitFor(() => expect(document.activeElement).toBe(input("title")));
  expect(input("title").getAttribute("aria-invalid")).toBe("true");
  expect(input("title").getAttribute("aria-describedby")).toBe("title-error");
  expect(save).not.toHaveBeenCalled();

  // Characters are counted, not UTF-16 units.
  type("title", "\u{1F44D}".repeat(5));
  type("code", "aa");
  type("price", "0");
  submit();
  await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
  expect(save.mock.calls[0][1]).toEqual({
    title: "\u{1F44D}".repeat(5),
    code: "aa",
    price: 0,
  });
});

test("an optional field with rules can be emptied", async () => {
  open({ id: "a", title: "One", code: "aa" });
  type("code", "");
  submit();
  await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
  expect(save.mock.calls[0][1]).toEqual({ id: "a", code: null });
});

test("a value that is older than the rules does not block the other fields", async () => {
  open({ id: "a", title: "Older title", price: 1 });
  type("price", "2");
  submit();
  await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
  expect(save.mock.calls[0][1]).toEqual({ id: "a", price: 2 });

  type("title", "Another title");
  await waitFor(() =>
    expect(errorOf("title")).toBe("Title must have at most 5 characters"),
  );
});

test("shows what only the server can check until the value is changed", async () => {
  refuse(
    { field: "code", message: "Code does not have the expected format" },
    { field: "price", message: "Price must be at most 9" },
  );
  open({ id: "a", title: "One" });
  type("code", "bb");
  type("price", "10");
  submit();
  await waitFor(() =>
    expect(errorOf("code")).toBe("Code does not have the expected format"),
  );
  expect(errorOf("price")).toBe("Price must be at most 9");
  await waitFor(() => expect(document.activeElement).toBe(input("code")));
  expect(screen.getByText(/2 fields need attention/)).toBeTruthy();

  type("code", "aa");
  await waitFor(() => expect(errorOf("code")).toBeUndefined());
  expect(errorOf("price")).toBe("Price must be at most 9");
  type("price", "9");
  submit();
  await waitFor(() => expect(save).toHaveBeenCalledTimes(2));
  expect(save.mock.calls[1][1]).toEqual({ id: "a", code: "aa", price: 9 });
  expect(screen.queryByRole("alert")).toBeNull();
});

test("an error of a field that was not sent does not block the form", async () => {
  refuse({ field: "price", message: "Price must be at least 0" });
  open({ id: "a", title: "One", price: -5 });
  type("title", "Two");
  submit();
  await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
  await waitFor(() => expect(input("title").value).toBe("Two"));
  submit();
  await waitFor(() => expect(save).toHaveBeenCalledTimes(2));
  expect(errorOf("price")).toBeUndefined();
});
