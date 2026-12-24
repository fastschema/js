import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";

import { RelationPickerList } from "./relation-picker-list";

import type { Filter, SchemaDefinition } from "fastschema";

const query = vi.hoisted(() => vi.fn());
const definition = {
  name: "tag",
  primary_field: "id",
  label_field: "name",
  fields: [{ type: "string", name: "name", label: "Name" }],
} as unknown as SchemaDefinition;
const id = "01a2a0f4-1111-7000-8000-000000056789";

vi.mock("fastschema/react", () => ({
  useFastSchema: () => ({
    fastschema: { schema: () => ({ definition: () => definition }) },
  }),
  useContentList: (options: { filter: Filter }) => {
    query(options.filter);
    return { result: { items: [{ id, name: "tag-a" }], total: 1 } };
  },
}));
vi.mock("@/components/fsui/fsfilter", () => ({
  FsFilter: ({
    value,
    onChange,
  }: {
    value?: Filter;
    onChange: (filter?: Filter) => void;
  }) => (
    <>
      <output>{JSON.stringify(value)}</output>
      <button onClick={() => onChange({ name: "x" })}>Set</button>
      <button onClick={() => onChange(undefined)}>Reset</button>
    </>
  ),
}));

const connected: Filter = { posts: { $eq: 1 } };

describe("RelationPickerList", () => {
  test("keeps to its records whatever the user filters by", () => {
    render(
      <RelationPickerList
        schemaName="tag"
        initialFilter={connected}
      />,
    );
    expect(screen.getByRole("status").textContent).toBe("{}");
    expect(query).toHaveBeenLastCalledWith(connected);

    fireEvent.click(screen.getByRole("button", { name: "Set" }));
    expect(query).toHaveBeenLastCalledWith({
      $and: [connected, { name: "x" }],
    });

    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(query).toHaveBeenLastCalledWith(connected);
  });

  test("is a table that shows short ids", () => {
    render(<RelationPickerList schemaName="tag" />);
    expect(screen.getByRole("table")).toBeTruthy();
    expect(screen.getAllByRole("columnheader")).toHaveLength(3);
    expect(screen.getByRole("link", { name: "01a2a..56789" })).toBeTruthy();
  });
});
