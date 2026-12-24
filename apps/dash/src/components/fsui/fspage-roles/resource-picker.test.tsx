// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, expect, test, vi } from "vitest";

import { ResourcePicker } from "./_components/resource-picker";

const resources = [
  {
    id: "api",
    name: "api",
    group: true,
    resources: [
      { id: "api.list", name: "list" },
      { id: "api.me", name: "me", meta: { public: true } },
    ],
  },
];

vi.mock("fastschema/react", () => ({
  useFastSchema: () => ({
    fastschema: { state: () => ({ appConfig: { resources } }) },
  }),
}));

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});
afterEach(cleanup);

const open = () => {
  const onSelect = vi.fn();
  render(
    <ResourcePicker
      trigger={<button type="button">Pick</button>}
      selectedResources={[]}
      onSelect={onSelect}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Pick" }));
  return onSelect;
};

test("a permission is one checkbox with its name", () => {
  const onSelect = open();
  const box = screen.getByRole("checkbox", { name: "api.list" });
  expect(box.closest('[role="button"]')).toBeNull();

  fireEvent.click(screen.getByText("api.list"));
  expect(box.getAttribute("aria-checked")).toBe("true");
  fireEvent.click(box);
  expect(box.getAttribute("aria-checked")).toBe("false");
  fireEvent.click(box);

  fireEvent.click(screen.getByRole("button", { name: "Add Selected" }));
  expect(onSelect).toHaveBeenCalledWith(["api.list"]);
});

test("a public resource is a disabled checkbox with its name", () => {
  open();
  const box = screen.getByRole("checkbox", { name: /^api\.me/ });
  expect((box as HTMLButtonElement).disabled).toBe(true);
});

test("a group is a button that opens and closes", () => {
  open();
  const group = screen.getByRole("button", { name: "api" });
  expect(group.tagName).toBe("BUTTON");
  expect(group.getAttribute("aria-expanded")).toBe("true");
  fireEvent.click(group);
  expect(group.getAttribute("aria-expanded")).toBe("false");
});
