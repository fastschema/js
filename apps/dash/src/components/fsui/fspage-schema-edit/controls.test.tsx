import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";

import { SchemaEditPage } from "./page";
import { editingFieldStore } from "./store";

import type { SchemaDefinition } from "fastschema";

vi.mock("fastschema/react", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useFastSchema: () => ({ fastschema: { schemas: () => ({}) } }),
}));

const definition = {
  name: "event",
  namespace: "events",
  label_field: "title",
  fields: [
    { type: "string", name: "title", label: "Title" },
    {
      type: "enum",
      name: "state",
      label: "State",
      enums: [{ value: "open", label: "Open" }],
    },
  ],
} as unknown as SchemaDefinition;

const button = (name: string) => screen.getByRole("button", { name });
const openTab = (name: string) =>
  fireEvent.mouseDown(screen.getByRole("tab", { name }));
const nameless = () =>
  screen
    .getAllByRole("button")
    .filter((b) => !b.textContent && !b.getAttribute("aria-label"));

beforeEach(() => {
  editingFieldStore.setState(undefined);
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  render(
    <SchemaEditPage
      initialDefinition={structuredClone(definition)}
      getSchemas={() => []}
    />,
  );
});

describe("Controls of the schema editor", () => {
  test.each(["Form View", "List View"])(
    "a field of the %s is moved by its named handle only",
    (tab) => {
      openTab(tab);
      const handle = button("Move Title");
      expect(handle.getAttribute("aria-roledescription")).toBe("sortable");
      expect(handle.parentElement?.closest('[role="button"]')).toBeNull();
      expect(nameless()).toEqual([]);
    },
  );

  test("the buttons of an enum value name the value", () => {
    fireEvent.click(button("Settings of field State"));
    const dialog = within(screen.getByRole("dialog"));
    const handle = dialog.getByRole("button", { name: "Move value open" });
    expect(handle.parentElement?.closest('[role="button"]')).toBeNull();
    dialog.getByRole("button", { name: "Delete value open" });
  });

  test("a new view does not rename the one that was looked at before", () => {
    openTab("List View");
    fireEvent.click(button("Rename view"));
    const name = () =>
      screen.getByRole<HTMLInputElement>("textbox", { name: "View name" });
    expect(name().value).toBe("default");
    fireEvent.keyDown(name(), { key: "Escape" });

    fireEvent.click(button("New view"));
    expect(name().value).toBe("");
    fireEvent.change(name(), { target: { value: "short" } });
    fireEvent.keyDown(name(), { key: "Enter" });
    // The last view cannot be deleted, so this one is an additional view.
    expect(button("Delete view").hasAttribute("disabled")).toBe(false);
  });

  test("no input asks for an unknown kind of autofill", () => {
    fireEvent.click(button("Settings of field Title"));
    expect(document.querySelector('[autocomplete="auto"]')).toBeNull();
  });
});
