import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";

import { RelationPicker } from "./relation-picker";

import type { Entity, SchemaDefinition } from "fastschema";
import type { RelationPickerProps } from "fastschema/react";

const PER_PAGE = 2;
const tags = ["a", "b", "c", "d"].map((id) => ({ id, name: `tag-${id}` }));
const definition = {
  name: "tag",
  primary_field: "id",
  label_field: "name",
  fields: [{ type: "string", name: "name", label: "Name" }],
} as unknown as SchemaDefinition;
const fastschema = {
  schema: () => ({ definition: () => definition }),
};

// Inside the hook of the SDK as well, so replace the request and not the hook.
vi.mock("fastschema/react", async (importOriginal) => {
  const original = await importOriginal<typeof import("fastschema/react")>();
  return {
    ...original,
    useFastSchema: () => ({ fastschema }),
    useContentList: ({ page }: { page: number }) => ({
      result: {
        items: tags.slice((page - 1) * PER_PAGE, page * PER_PAGE),
        total: tags.length,
        per_page: PER_PAGE,
        current_page: page,
        last_page: 2,
      },
      isLoading: false,
      isFetching: false,
      reFetch: vi.fn(),
    }),
  };
});

const onChange = vi.fn();
const relationField = {
  name: "tags",
  type: "relation",
  relation: { schema: "tag", type: "m2m" },
} as unknown as RelationPickerProps["relationField"];

const { FastSchemaContext } = await import("fastschema/react");

const Picker = ({ multiple = true }: { multiple?: boolean }) => {
  const [value, setValue] = useState<Entity[]>([]);
  return (
    <FastSchemaContext.Provider
      value={{ fastschema, setAuthUser: vi.fn() } as never}
    >
      <RelationPicker
        schemaName="tag"
        relationField={
          multiple
            ? relationField
            : ({
                ...relationField,
                relation: { schema: "tag", type: "o2m", owner: false },
              } as never)
        }
        value={value}
        onSelectionChange={(items) => {
          onChange(items);
          setValue(items);
        }}
      />
    </FastSchemaContext.Provider>
  );
};

const open = () =>
  fireEvent.click(screen.getByRole("button", { name: /Select tag/ }));
const row = (index: number) =>
  screen.getAllByRole("checkbox", { name: "Select row" })[index];
const confirm = () =>
  fireEvent.click(screen.getByRole("button", { name: /^Confirm/ }));
const names = () => onChange.mock.lastCall?.[0].map((t: Entity) => t.name);

describe("RelationPicker while a record is created", () => {
  beforeEach(() => {
    onChange.mockReset();
    globalThis.ResizeObserver ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  });

  test("keeps the records of every page, and adds to an earlier choice", () => {
    render(<Picker />);
    open();
    fireEvent.click(row(0));
    fireEvent.click(screen.getByRole("button", { name: "Go to next page" }));
    fireEvent.click(row(0));
    confirm();
    expect(names()).toEqual(["tag-a", "tag-c"]);

    open();
    expect(row(0).getAttribute("aria-checked")).toBe("true");
    expect(row(1).getAttribute("aria-checked")).toBe("false");
    fireEvent.click(row(1));
    confirm();
    expect(names()).toEqual(["tag-a", "tag-c", "tag-b"]);
  });

  test("the title names the field and the filter button has a name", () => {
    render(<Picker />);
    open();
    expect(screen.getByRole("dialog", { name: "Select tags" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Filter" })).toBeTruthy();
  });

  test("starts again from the confirmed choice after a cancel", () => {
    render(<Picker />);
    open();
    fireEvent.click(row(0));
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    open();
    expect(row(0).getAttribute("aria-checked")).toBe("false");
  });

  test("replaces the record of a single relation", () => {
    render(<Picker multiple={false} />);
    open();
    fireEvent.click(row(0));
    confirm();
    open();
    fireEvent.click(row(1));
    confirm();
    expect(names()).toEqual(["tag-b"]);
  });
});
