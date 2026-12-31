import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { FsRequestError } from "fastschema";
import { toast } from "sonner";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { SchemaEditPage } from "./page";
import { editingFieldStore } from "./store";

import type { FieldDefinition, SchemaDefinition } from "fastschema";

const mocks = vi.hoisted(() => ({ update: vi.fn(), create: vi.fn() }));

vi.mock("fastschema/react", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useFastSchema: () => ({ fastschema: { schemas: () => mocks } }),
}));
vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));

const open = (field: Partial<FieldDefinition>) => {
  const definition = {
    name: "event",
    namespace: "events",
    label_field: "note",
    fields: [{ type: "string", name: "note", label: "Note", ...field }],
  } as unknown as SchemaDefinition;
  render(
    <SchemaEditPage
      initialDefinition={definition}
      getSchemas={() => [definition]}
    />,
  );
  fireEvent.click(
    screen.getByRole("button", { name: "Settings of field Note" }),
  );
  fireEvent.click(screen.getByRole("button", { name: "Validation" }));
};
const dialog = () => within(screen.getByRole("dialog"));
const rule = (label: string) =>
  dialog().getByLabelText<HTMLInputElement>(label);
const set = (label: string, value: string) =>
  fireEvent.change(rule(label), { target: { value } });
const saveField = async () => {
  fireEvent.click(dialog().getByRole("button", { name: "Save" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
};
const savedField = async () => {
  fireEvent.submit(document.querySelector("form") as HTMLFormElement);
  await waitFor(() => expect(mocks.update).toHaveBeenCalled());
  return mocks.update.mock.calls[0][1].schema.fields[0];
};

beforeEach(() => {
  editingFieldStore.setState(undefined);
  mocks.update
    .mockReset()
    .mockImplementation((_name, { schema }) =>
      Promise.resolve({ definition: () => schema }),
    );
  vi.mocked(toast.error).mockReset();
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});
afterEach(cleanup);

test("saves the rules of a text field", async () => {
  open({});
  set("Minimum length", "3");
  set("Maximum length", "2");
  fireEvent.click(dialog().getByRole("button", { name: "Save" }));
  expect(
    await dialog().findByText(
      "Maximum length must not be less than the minimum length",
    ),
  ).toBeTruthy();
  expect(rule("Maximum length").getAttribute("aria-invalid")).toBe("true");

  set("Maximum length", "80");
  set("Pattern", "^[a-z]+$");
  set("Message for the pattern", "Use small letters");
  fireEvent.click(rule("Not empty"));
  await saveField();
  expect((await savedField()).validation).toEqual({
    min_length: 3,
    max_length: 80,
    pattern: "^[a-z]+$",
    message: "Use small letters",
    not_empty: true,
  });
});

test("saves the rules of a number field", async () => {
  open({ type: "float64" });
  expect(dialog().queryByLabelText("Pattern")).toBeNull();
  set("Minimum", "-0.5");
  set("Maximum", "10.5");
  await saveField();
  expect((await savedField()).validation).toEqual({ min: -0.5, max: 10.5 });
});

test("saves a large bound of a float field", async () => {
  open({ type: "float64", validation: { min: 1e16 } });
  set("Maximum", "1e300");
  await saveField();
  expect((await savedField()).validation).toEqual({ min: 1e16, max: 1e300 });
});

test("removes the rules that are emptied", async () => {
  open({ validation: { min_length: 3 } });
  expect(rule("Minimum length").value).toBe("3");
  set("Minimum length", "");
  expect(rule("Minimum length").value).toBe("");
  await saveField();
  expect(await savedField()).not.toHaveProperty("validation");
});

test("does not send rules that do not fit the type", async () => {
  open({ type: "int", validation: { min_length: 3, min: 1 } });
  await saveField();
  expect((await savedField()).validation).toEqual({ min: 1 });
});

test("says that other types have no rules", () => {
  open({ type: "bool" });
  expect(
    dialog().getByText(/no rules for fields of the type "bool"/),
  ).toBeTruthy();
});

test("names the field if the server refuses a rule", async () => {
  mocks.update.mockRejectedValue(
    new FsRequestError("schema validation failed", 422, undefined, {
      code: "422",
      data: {
        field_errors: [
          { field: "note", message: "invalid pattern: missing )" },
        ],
      },
    }),
  );
  open({ validation: { pattern: "(" } });
  set("Maximum length", "9");
  await saveField();
  fireEvent.submit(document.querySelector("form") as HTMLFormElement);
  await waitFor(() =>
    expect(toast.error).toHaveBeenCalledWith(
      'Failed to save schema: Field "note": invalid pattern: missing )',
    ),
  );
});

test("says how to keep a large bound that was not touched", async () => {
  open({ type: "int64", validation: { max: 2 ** 60 } });
  fireEvent.submit(document.querySelector("form") as HTMLFormElement);
  await waitFor(() =>
    expect(toast.error).toHaveBeenCalledWith(
      expect.stringMatching(
        /^Schema not saved: Field "note": Maximum: .* change the schema in its file or with the API/,
      ),
    ),
  );
  expect(mocks.update).not.toHaveBeenCalled();
});
