import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { schemaDefinitionDefaultValues } from "fastschema";
import { beforeEach, describe, expect, test, vi } from "vitest";

import { SchemaEditPage } from "./page";

import type { SchemaDefinition } from "fastschema";

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  update: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("fastschema/react", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useFastSchema: () => ({
    fastschema: {
      schemas: () => ({ create: mocks.create, update: mocks.update }),
    },
  }),
}));
vi.mock("sonner", () => ({ toast: { error: mocks.toastError } }));

const definition = () =>
  ({
    name: "tag",
    namespace: "tags",
    label_field: "name",
    fields: [
      { type: "string", name: "name", label: "Name", server_name: "name" },
    ],
  }) as unknown as SchemaDefinition;

const renderPage = (
  props: Partial<React.ComponentProps<typeof SchemaEditPage>> = {},
) =>
  render(
    <SchemaEditPage
      initialDefinition={definition()}
      getSchemas={() => []}
      {...props}
    />,
  );

/** The server answers with the stored definition, which has no server_name. */
const answer = (schema: SchemaDefinition) => ({
  definition: () => ({
    ...structuredClone(schema),
    fields: schema.fields.map(({ server_name: _, ...field }) => field),
  }),
});

const editField = (
  label: string,
  change: { name?: string; label?: string },
) => {
  fireEvent.click(screen.getByRole("button", { name: label }));
  if (change.name) {
    fireEvent.change(screen.getByLabelText("Field name"), {
      target: { value: change.name },
    });
  }
  const input = screen.getByLabelText("Field label");
  if (change.label) {
    fireEvent.change(input, { target: { value: change.label } });
  }
  fireEvent.keyDown(input, { key: "Enter" });
};

const addIntField = async () => {
  fireEvent.click(screen.getByRole("button", { name: "Int" }));
  return screen.findByLabelText<HTMLInputElement>("Field name");
};

const save = () =>
  fireEvent.submit(document.querySelector("form") as HTMLFormElement);

describe("SchemaEditPage save", () => {
  beforeEach(() => {
    mocks.update
      .mockReset()
      .mockImplementation(async (_name, { schema }) => answer(schema));
    mocks.create
      .mockReset()
      .mockImplementation(async (schema) => answer(schema));
    mocks.toastError.mockReset();
    globalThis.ResizeObserver ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  });

  test("saves a field committed with Enter from the name input", async () => {
    renderPage();
    const name = await addIntField();
    fireEvent.change(name, { target: { value: "total_amount" } });
    fireEvent.keyDown(name, { key: "Enter" });
    save();

    await waitFor(() => expect(mocks.update).toHaveBeenCalledTimes(1));
    const { schema } = mocks.update.mock.calls[0][1];
    expect(schema.fields).toContainEqual(
      expect.objectContaining({ name: "total_amount", label: "Total Amount" }),
    );
  });

  test("saves a field whose label was typed", async () => {
    renderPage();
    const name = await addIntField();
    fireEvent.change(name, { target: { value: "amount" } });
    const label = screen.getByLabelText("Field label");
    fireEvent.change(label, { target: { value: "Total" } });
    fireEvent.keyDown(label, { key: "Enter" });
    save();

    await waitFor(() => expect(mocks.update).toHaveBeenCalledTimes(1));
    const { schema } = mocks.update.mock.calls[0][1];
    expect(schema.fields).toContainEqual(
      expect.objectContaining({ name: "amount", label: "Total" }),
    );
  });

  test("says why an invalid schema is not saved", async () => {
    renderPage();
    await addIntField();
    save();

    await waitFor(() =>
      expect(mocks.toastError).toHaveBeenCalledWith(
        expect.stringContaining("Label is required"),
      ),
    );
    expect(mocks.update).not.toHaveBeenCalled();
  });

  test("saves a rename of the label field", async () => {
    renderPage();
    editField("Name", { name: "headline" });
    save();

    await waitFor(() => expect(mocks.update).toHaveBeenCalledTimes(1));
    expect(mocks.toastError).not.toHaveBeenCalled();
    const [name, { schema, rename_fields }] = mocks.update.mock.calls[0];
    expect(name).toBe("tag");
    expect(schema.label_field).toBe("headline");
    expect(rename_fields).toEqual([{ from: "name", to: "headline" }]);
  });

  test("the label follows the name until somebody writes one", () => {
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: "Name" }));
    const name = screen.getByLabelText("Field name");
    const label = screen.getByLabelText<HTMLInputElement>("Field label");
    fireEvent.change(name, { target: { value: "first_name" } });
    expect(label.value).toBe("First Name");
    fireEvent.change(label, { target: { value: "Name" } });
    fireEvent.change(name, { target: { value: "given_name" } });
    expect(label.value).toBe("Name");
  });

  test("creates a schema with one field", async () => {
    renderPage({
      initialDefinition: {
        ...structuredClone(schemaDefinitionDefaultValues),
        name: "",
      },
    });
    for (const [name, value] of [
      ["schema name", "event"],
      ["namespace", "events"],
    ]) {
      fireEvent.click(screen.getByRole("button", { name: `Edit ${name}` }));
      const input = screen.getByRole("textbox", { name });
      fireEvent.change(input, { target: { value } });
      fireEvent.keyDown(input, { key: "Enter" });
    }
    const name = await addIntField();
    fireEvent.change(name, { target: { value: "seats" } });
    fireEvent.keyDown(name, { key: "Enter" });
    save();

    await waitFor(() => expect(mocks.create).toHaveBeenCalledTimes(1));
    expect(mocks.create.mock.calls[0][0].fields).toHaveLength(1);
  });

  test("reports a renamed field as an unsaved change until it is saved", async () => {
    const onValuesChange = vi.fn();
    renderPage({ onValuesChange });
    const hasChanges = () => onValuesChange.mock.lastCall?.[0].hasChanges;
    editField("Name", { name: "headline" });
    await waitFor(() => expect(hasChanges()).toBe(true));

    save();
    await waitFor(() => expect(hasChanges()).toBe(false));
    expect(screen.getByRole("button", { name: "Save" })).toHaveProperty(
      "disabled",
      true,
    );
  });

  test("does not send a saved rename a second time", async () => {
    renderPage();
    editField("Name", { name: "headline" });
    save();
    await waitFor(() => expect(mocks.update).toHaveBeenCalledTimes(1));

    // The label followed the name, because nobody had written another one.
    editField("Headline", { label: "Title" });
    save();
    await waitFor(() => expect(mocks.update).toHaveBeenCalledTimes(2));
    expect(mocks.update.mock.calls[1][1].rename_fields).toEqual([]);
  });

  test("keeps the edits when the server refuses them", async () => {
    mocks.update.mockRejectedValueOnce(new Error("no"));
    renderPage();
    editField("Name", { label: "Headline" });
    save();
    await waitFor(() => expect(mocks.toastError).toHaveBeenCalled());
    expect(screen.getByRole("button", { name: "Headline" })).toBeTruthy();
  });
});
