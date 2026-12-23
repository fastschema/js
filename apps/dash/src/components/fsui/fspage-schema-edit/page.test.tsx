import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";

import { SchemaEditPage } from "./page";

import type { SchemaDefinition } from "fastschema";

const mocks = vi.hoisted(() => ({
  update: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("fastschema/react", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useFastSchema: () => ({
    fastschema: { schemas: () => ({ update: mocks.update }) },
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

const renderPage = () =>
  render(
    <SchemaEditPage
      initialDefinition={definition()}
      getSchemas={() => []}
    />,
  );

const addIntField = async () => {
  fireEvent.click(screen.getByRole("button", { name: "Int" }));
  return screen.findByLabelText<HTMLInputElement>("Field name");
};

const save = () =>
  fireEvent.submit(document.querySelector("form") as HTMLFormElement);

describe("SchemaEditPage save", () => {
  beforeEach(() => {
    mocks.update.mockReset().mockResolvedValue({});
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
});
