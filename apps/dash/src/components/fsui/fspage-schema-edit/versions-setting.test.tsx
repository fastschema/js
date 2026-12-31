import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";

import { SchemaEditPage } from "./page";

import type { SchemaDefinition } from "fastschema";

const update = vi.hoisted(() => vi.fn());

vi.mock("fastschema/react", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useFastSchema: () => ({ fastschema: { schemas: () => ({ update }) } }),
}));
vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));

const renderPage = (extra: Partial<SchemaDefinition> = {}) => {
  const definition = {
    name: "post",
    namespace: "posts",
    label_field: "title",
    fields: [
      { type: "string", name: "title", label: "Title" },
      { type: "string", name: "pin", label: "Pin" },
    ],
    ...extra,
  } as unknown as SchemaDefinition;
  render(
    <SchemaEditPage
      initialDefinition={definition}
      getSchemas={() => []}
    />,
  );
};
const save = async () => {
  await act(async () => {
    fireEvent.submit(document.querySelector("form") as HTMLFormElement);
  });
  await waitFor(() => expect(update).toHaveBeenCalled());
  return (update.mock.calls[0][1] as { schema: SchemaDefinition }).schema;
};
const toggle = () => fireEvent.click(screen.getByLabelText("Versions"));
const keep = () => screen.queryByLabelText("Versions to keep of a record");

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

beforeEach(() => {
  vi.clearAllMocks();
  update.mockImplementation(async (_: string, data: { schema: object }) => ({
    definition: () => structuredClone(data.schema),
  }));
});

describe("versions of a schema", () => {
  test("tell what a role with the permission can see", () => {
    renderPage();
    expect(screen.queryByText(/all former states/)).toBeNull();
    toggle();
    expect(screen.getByText(/all former states/)).toBeTruthy();
    // They can be from before the switch was turned off.
    expect(screen.getByText(/versions purge post/)).toBeTruthy();
  });

  test("tell nothing about old versions if they are on already", () => {
    renderPage({ versions: {} });
    expect(screen.getByText(/all former states/)).toBeTruthy();
    expect(screen.queryByText(/versions purge/)).toBeNull();
  });

  test("tell that the history ends if they are turned off", () => {
    renderPage({ versions: {} });
    expect(screen.queryByText(/history of the records ends/)).toBeNull();
    toggle();
    expect(screen.getByText(/history of the records ends/)).toBeTruthy();
    toggle();
    expect(screen.queryByText(/history of the records ends/)).toBeNull();
  });

  test("are off until the switch is on", async () => {
    renderPage();
    expect(keep()).toBeNull();
    toggle();
    fireEvent.change(keep() as HTMLElement, { target: { value: "12" } });
    expect((await save()).versions).toEqual({ keep: 12 });
  });

  test("can be turned off again", async () => {
    renderPage({ versions: { keep: 12 } });
    toggle();
    expect(keep()).toBeNull();
    expect((await save()).versions).toBeUndefined();
  });

  test("can have the default of the server", async () => {
    renderPage({ versions: { keep: 12 } });
    fireEvent.change(keep() as HTMLElement, { target: { value: "" } });
    expect((await save()).versions?.keep).toBeUndefined();
  });

  test("keep the excluded fields", async () => {
    renderPage({ versions: { keep: 5, exclude: ["pin"] } });
    toggle();
    toggle();
    fireEvent.change(keep() as HTMLElement, { target: { value: "6" } });
    expect((await save()).versions).toEqual({ keep: 6, exclude: ["pin"] });
  });

  test("still exclude a field that gets another name", async () => {
    renderPage({ versions: { exclude: ["pin"] } });
    fireEvent.click(screen.getByRole("button", { name: "Pin" }));
    fireEvent.change(screen.getByLabelText("Field name"), {
      target: { value: "secret" },
    });
    fireEvent.keyDown(screen.getByLabelText("Field label"), { key: "Enter" });
    expect((await save()).versions).toEqual({ exclude: ["secret"] });
  });

  test("are not offered for system schemas", () => {
    renderPage({ is_system_schema: true });
    expect(screen.queryByLabelText("Versions")).toBeNull();
  });
});
