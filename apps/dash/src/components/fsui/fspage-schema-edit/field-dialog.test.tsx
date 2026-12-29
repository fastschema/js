import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { schemaDefinitionDefaultValues } from "fastschema";
import { beforeEach, describe, expect, test, vi } from "vitest";

import { SchemaEditPage } from "./page";
import { editingFieldStore } from "./store";

import type { SchemaDefinition } from "fastschema";

const mocks = vi.hoisted(() => ({ update: vi.fn(), create: vi.fn() }));

vi.mock("fastschema/react", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useFastSchema: () => ({
    fastschema: { schemas: () => mocks },
  }),
}));
vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));

const schema = (fields: object[]) =>
  ({
    name: "event",
    namespace: "events",
    label_field: "title",
    fields: [{ type: "string", name: "title", label: "Title" }, ...fields],
  }) as unknown as SchemaDefinition;

const open = (definition: SchemaDefinition) =>
  render(
    <SchemaEditPage
      initialDefinition={definition}
      getSchemas={() => [schema([])]}
    />,
  );
const click = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole("button", { name }));
const dialog = () => screen.getByRole("dialog");
const saveDialog = () =>
  fireEvent.click(within(dialog()).getByRole("button", { name: "Save" }));

beforeEach(() => {
  editingFieldStore.setState(undefined);
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

describe("Field dialog", () => {
  test("accepts an emptied size", async () => {
    open(schema([{ type: "string", name: "note", label: "Note", size: 20 }]));
    click("Settings of field Note");
    click("Data");
    const size = within(dialog()).getByLabelText<HTMLInputElement>("Size");
    fireEvent.change(size, { target: { value: "" } });
    expect(size.value).toBe("");
    saveDialog();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  test.each([
    ["int64", "", undefined],
    ["int64", "5", "5"],
    ["bool", "", undefined],
    ["time", "", undefined],
    ["uuid", "", undefined],
    ["json", "", undefined],
    ["string", "", ""],
    ["text", "", ""],
  ])("saves the default of a field: %s, %j", async (type, value, saved) => {
    mocks.update.mockClear();
    mocks.update.mockResolvedValue({ definition: () => schema([]) });
    open(schema([{ type, name: "note", label: "Note", default: "1" }]));
    click("Settings of field Note");
    click("Data");
    const input = within(dialog()).getByLabelText("Default value");
    fireEvent.change(input, { target: { value } });
    saveDialog();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    click(/^Save/);
    await waitFor(() => expect(mocks.update).toHaveBeenCalled());
    expect(mocks.update.mock.calls[0][1].schema.fields[1].default).toBe(saved);
  });

  test("opens the tab with the error when it cannot be saved", async () => {
    open(schema([{ type: "string", name: "note", label: "" }]));
    click("Settings of field note");
    click("Data");
    expect(within(dialog()).queryByLabelText("Label")).toBeNull();
    saveDialog();
    expect(await within(dialog()).findByText("Label is required")).toBeTruthy();
  });

  test("asks for the values of a new enum at once", () => {
    open(schema([]));
    fireEvent.click(screen.getAllByRole("button", { name: "Enum" })[0]);
    expect(within(dialog()).getByText("Add Enum Item")).toBeTruthy();
  });

  test("explains the relation types with the names of the schemas", async () => {
    open(
      schema([
        {
          type: "relation",
          name: "host",
          label: "Host",
          // The server leaves out an owner that is false.
          relation: { schema: "person", field: "events", type: "o2m" },
        },
      ]),
    );
    click("Settings of field Host");
    const selected = within(dialog()).getByRole("radio", {
      name: "Each event has one person",
    });
    expect(selected.getAttribute("aria-checked")).toBe("true");
    const many = within(dialog()).getByRole("radio", {
      name: "Each event has many person records",
    });
    fireEvent.click(many);
    expect(many.getAttribute("aria-checked")).toBe("true");
  });

  test("selects no relation type for the user, and asks for one", async () => {
    open(schema([]));
    fireEvent.click(screen.getAllByRole("button", { name: "Relation" })[0]);
    for (const radio of within(dialog()).getAllByRole("radio")) {
      expect(radio.getAttribute("aria-checked")).toBe("false");
    }
    fireEvent.click(within(dialog()).getAllByRole("radio")[0]);
    saveDialog();
    expect(
      await within(dialog()).findByText("Relation schema is required"),
    ).toBeTruthy();
    expect(within(dialog()).getByText("Name is required")).toBeTruthy();
  });
});

describe("A new schema", () => {
  const setName = (field: string, value: string) => {
    click(`Edit ${field}`);
    const input = screen.getByRole("textbox", { name: field });
    fireEvent.change(input, { target: { value } });
    fireEvent.keyDown(input, { key: "Enter" });
  };

  test("starts with a hint, and its namespace follows the name", () => {
    open({ ...structuredClone(schemaDefinitionDefaultValues), name: "" });
    expect(screen.getByText(/^No fields yet/)).toBeTruthy();
    setName("schema name", "event");
    setName("schema name", "meeting");
    expect(screen.getAllByText("meeting")).toHaveLength(2);
    setName("namespace", "talks");
    setName("schema name", "talk");
    expect(screen.getByText("talks")).toBeTruthy();
  });

  test("does not move the table of an existing schema", () => {
    open({ ...schema([]), namespace: "event" });
    setName("schema name", "meeting");
    expect(screen.getByText("event")).toBeTruthy();
  });
});
