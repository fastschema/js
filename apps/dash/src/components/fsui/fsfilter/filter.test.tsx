import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";

import { FsFilter } from "./filter";

import type { Filter, SchemaDefinition } from "fastschema";

vi.mock("fastschema/react", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useFastSchema: () => ({ fastschema: { schema: () => undefined } }),
}));

const schema = {
  name: "post",
  fields: [
    { type: "string", name: "title", label: "Title" },
    { type: "int", name: "views", label: "Views" },
    { type: "time", name: "published_at", label: "Published At" },
  ],
} as unknown as SchemaDefinition;

const onChange = vi.fn();
const filterUi = (value?: Filter) => (
  <FsFilter
    schema={schema}
    value={value}
    onChange={onChange}
  />
);
const open = (value?: Filter) => {
  const view = render(filterUi(value));
  fireEvent.click(screen.getByRole("button", { name: /^Filter/ }));
  return view;
};
const apply = () =>
  fireEvent.click(screen.getByRole("button", { name: "Apply filters" }));

describe("FsFilter", () => {
  beforeEach(() => {
    onChange.mockReset();
    localStorage.clear();
    globalThis.ResizeObserver ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  });

  test("opens a between filter whose dates are strings", () => {
    const filter = {
      published_at: {
        $gte: "2026-01-02T03:04:00.000Z",
        $lte: "2026-02-03T04:05:00.000Z",
      },
    };
    open(filter);
    expect(screen.getByText(/Jan 2, 2026/)).toBeTruthy();
    expect(screen.getByText(/Feb 3, 2026/)).toBeTruthy();
    apply();
    expect(onChange).toHaveBeenCalledWith(filter);
  });

  test("shows no date for a value that is not a date", () => {
    open({ published_at: { $gte: "soon", $lte: "later" } });
    expect(screen.getByRole("button", { name: "From" })).toBeTruthy();
  });

  test("stays open and marks a condition without a value", () => {
    open({ views: { $gt: 5 } });
    const value = screen.getByDisplayValue("5");
    fireEvent.change(value, { target: { value: "" } });
    apply();
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toBe("Please enter a value");

    fireEvent.change(screen.getByRole("spinbutton"), {
      target: { value: "7" },
    });
    expect(screen.queryByRole("alert")).toBeNull();
    apply();
    expect(onChange).toHaveBeenCalledWith({ views: { $gt: 7 } });
  });

  test("ignores a row without a field", () => {
    open();
    apply();
    expect(onChange).toHaveBeenCalledWith(undefined);
  });

  test("always shows the filter it is given", () => {
    localStorage.setItem("fsfilter_content_post", '{"title":"old"}');
    const view = open({ views: 1 });
    expect(screen.queryByDisplayValue("old")).toBeNull();
    fireEvent.change(screen.getByDisplayValue("1"), { target: { value: "2" } });
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });

    // An edit that was not applied is dropped.
    fireEvent.click(screen.getByRole("button", { name: /^Filter/ }));
    expect(screen.getByDisplayValue("1")).toBeTruthy();
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });

    view.rerender(filterUi());
    expect(screen.getByRole("button", { name: /^Filter/ }).textContent).toBe(
      "Filter",
    );
  });

  test("every control of a condition has a name", () => {
    open({ views: { $gt: 5 }, title: "x", published_at: { $null: true } });
    for (const name of ["Field", "Operator", "Value"]) {
      expect(screen.getAllByLabelText(name)).toHaveLength(3);
    }
    expect(
      screen.getAllByRole("button", { name: "Remove filter" }),
    ).toHaveLength(3);
    // One operator joins them all, so only one control changes it.
    expect(screen.getAllByLabelText("Combine with")).toHaveLength(1);
    expect(screen.queryByRole("button", { name: "Filter Records" })).toBeNull();
  });

  test("a value of a list can be removed with the keyboard", () => {
    open({ views: { $in: [1, 2] } });
    fireEvent.click(screen.getByRole("button", { name: "Remove 1" }));
    apply();
    expect(onChange).toHaveBeenCalledWith({ views: { $in: [2] } });
  });

  test("a date can be cleared from its calendar", () => {
    open({ published_at: { $gt: "2026-01-02T03:04:00.000Z" } });
    fireEvent.click(screen.getByRole("button", { name: /Jan 2, 2026/ }));
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(screen.queryByText(/Jan 2, 2026/)).toBeNull();
  });

  test("the calendar opens at the date and reaches later years", () => {
    open({ published_at: { $gt: "2031-05-15T12:00:00.000Z" } });
    fireEvent.click(screen.getByRole("button", { name: /May 15, 2031/ }));
    expect(screen.getByRole("dialog", { name: "Select date" })).toBeTruthy();
    expect(screen.getByRole("grid", { name: "May 2031" })).toBeTruthy();
    const next = screen.getByRole("button", { name: /next month/i });
    expect(next.getAttribute("aria-disabled")).not.toBe("true");
  });
});
