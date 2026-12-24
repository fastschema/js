import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";

import { ContentList } from "./content-list";

import type { SchemaDefinition } from "fastschema";
import type { ComponentProps } from "react";

const mocks = vi.hoisted(() => ({
  query: vi.fn(),
  reFetch: vi.fn(),
}));

const definition = {
  name: "tag",
  namespace: "tags",
  primary_field: "id",
  label_field: "name",
  fields: [
    { type: "string", name: "name", label: "Name", sortable: true },
    { type: "int", name: "views", label: "Views", sortable: true },
    {
      type: "relation",
      name: "posts",
      label: "Posts",
      sortable: true,
      relation: { schema: "post", field: "tags", type: "m2m" },
    },
    { type: "text", name: "body", label: "Body" },
    { type: "bool", name: "live", label: "Live" },
    { type: "time", name: "created_at", label: "Created", immutable: true },
  ],
} as unknown as SchemaDefinition;

// One object for all renders, like the real client.
const client = {
  schema: () => ({ definition: () => definition }),
  relationInfo: () => ({ labelCol: "title", primaryCol: "id" }),
};

vi.mock("fastschema/react", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useFastSchema: () => ({ fastschema: client }),
  useContentList: (props: unknown) => mocks.query(props),
}));

const page = (over: object = {}) => ({
  result: {
    items: [
      { id: "1", name: "one", views: 1 },
      { id: "2", name: "two", views: 2 },
    ],
    total: 30,
    per_page: 10,
    current_page: 1,
    last_page: 3,
    ...over,
  },
  isLoading: false,
  isFetching: false,
  reFetch: mocks.reFetch,
});

const list = (props: Partial<ComponentProps<typeof ContentList>> = {}) => (
  <ContentList
    schemaName="tag"
    initialPagination={{ page: 1, limit: 10 }}
    {...props}
  />
);

const sortBy = async (column: string, order: "Asc" | "Desc") => {
  fireEvent.keyDown(screen.getByRole("button", { name: column }), {
    key: "Enter",
  });
  fireEvent.click(await screen.findByRole("menuitem", { name: order }));
};

describe("ContentList", () => {
  beforeEach(() => {
    mocks.reFetch.mockReset();
    mocks.query.mockReset().mockReturnValue(page());
  });

  test("asks the server for the sort order", async () => {
    const onSortChange = vi.fn();
    const view = render(list({ onSortChange }));
    await sortBy("Views", "Desc");
    expect(onSortChange).toHaveBeenLastCalledWith("-views");
    await sortBy("Created At", "Asc");
    expect(onSortChange).toHaveBeenLastCalledWith("created_at");

    view.rerender(list({ onSortChange, sort: "-views" }));
    expect(mocks.query).toHaveBeenLastCalledWith(
      expect.objectContaining({ sort: "-views" }),
    );
    // The rows stay in the order of the server.
    const names = screen.getAllByText(/^(one|two)$/).map((e) => e.textContent);
    expect(names).toEqual(["one", "two"]);
  });

  test("sorts without the help of the page", async () => {
    const onPaginationChange = vi.fn();
    render(list({ onPaginationChange }));
    await sortBy("Views", "Asc");
    await waitFor(() =>
      expect(mocks.query).toHaveBeenLastCalledWith(
        expect.objectContaining({ sort: "views" }),
      ),
    );
    expect(onPaginationChange).toHaveBeenCalledWith(1, 10);
  });

  test("offers no sorting for a relation", () => {
    render(list());
    expect(screen.getByRole("button", { name: "Name" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Posts" })).toBeNull();
  });

  test("shows a failed request and tries again", () => {
    mocks.query.mockReturnValue({
      error: new Error("Server is down"),
      isLoading: false,
      isFetching: false,
      reFetch: mocks.reFetch,
    });
    render(list());
    expect(screen.getByText("Server is down")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(mocks.reFetch).toHaveBeenCalledTimes(1);
  });

  test("goes to the last page when the page is past the end", () => {
    const onPaginationChange = vi.fn();
    mocks.query.mockReturnValue(
      page({ items: [], current_page: 4, last_page: 3 }),
    );
    render(
      list({ onPaginationChange, initialPagination: { page: 4, limit: 10 } }),
    );
    expect(onPaginationChange).toHaveBeenCalledWith(3, 10, { replace: true });
    expect(screen.queryByText(/No Tag records yet/)).toBeNull();
  });

  test("clears the selection when the page or the filter changes", async () => {
    const view = render(list());
    for (const props of [
      { initialPagination: { page: 2, limit: 10 } },
      { filter: { name: "one" } },
    ]) {
      fireEvent.click(
        screen.getAllByRole("checkbox", { name: "Select row" })[0],
      );
      expect(screen.getByText(/1 selected/)).toBeTruthy();
      view.rerender(list(props));
      await waitFor(() => expect(screen.queryByText(/1 selected/)).toBeNull());
      view.rerender(list());
      expect(screen.queryByText(/1 selected/)).toBeNull();
    }
  });
});

describe("ContentList table", () => {
  beforeEach(() => {
    mocks.query.mockReset().mockReturnValue(
      page({
        items: [
          {
            id: "1",
            name: "one",
            live: true,
            body: "<h2>Head</h2><p>a &lt; b &amp; c</p>",
            posts: ["First", "Second", "Third"].map((title, i) => ({
              id: String(i + 1),
              title,
            })),
          },
          { id: "2", name: "two", live: false, body: "a < b\nand c > d" },
        ],
      }),
    );
  });

  test("is a table for screen readers, with the order in the header", () => {
    render(list({ sort: "-name", onSortChange: vi.fn() }));
    expect(screen.getAllByRole("row")).toHaveLength(3);
    const header = (name: string) =>
      screen
        .getAllByRole("columnheader")
        .find((cell) => cell.textContent === name);
    expect(header("Name")?.getAttribute("aria-sort")).toBe("descending");
    expect(header("Views")?.getAttribute("aria-sort")).toBe("none");
    expect(header("Posts")?.hasAttribute("aria-sort")).toBe(false);
    expect(
      screen.getByRole("combobox", { name: "Rows per page" }),
    ).toBeTruthy();
  });

  test("shows rich text as plain text, and plain text as it is", () => {
    render(list());
    expect(screen.getByText("Head a < b & c")).toBeTruthy();
    expect(screen.getByText(/^a < b\s+and c > d$/)).toBeTruthy();
  });

  test("says that a number too large for JavaScript is rounded", () => {
    mocks.query.mockReturnValue(
      page({ items: [{ id: "1", name: "one", views: 2 ** 60 }] }),
    );
    render(list());
    expect(screen.getByText(`about ${2 ** 60}`)).toBeTruthy();
  });

  test("shows a boolean as a word for screen readers", () => {
    render(list());
    expect(screen.getByRole("cell", { name: "Yes" })).toBeTruthy();
    expect(screen.getByRole("cell", { name: "No" })).toBeTruthy();
  });

  test("shows the first related record and opens the others", () => {
    render(list());
    expect(screen.getByText("First")).toBeTruthy();
    expect(screen.queryByText("Second")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Show 2 more" }));
    expect(screen.getByText("Second")).toBeTruthy();
    expect(screen.getByText("Third")).toBeTruthy();
  });

  test("gives the focus back to the row menu after its dialog", async () => {
    render(list());
    const menu = screen.getAllByRole("button", { name: "Row actions" })[1];
    fireEvent.keyDown(menu, { key: "Enter" });
    fireEvent.click(await screen.findByRole("menuitem", { name: /Delete/ }));
    fireEvent.click(await screen.findByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(menu.isConnected).toBe(true);
    await waitFor(() => expect(document.activeElement).toBe(menu));
  });

  test("an empty table can be scrolled with the keyboard", () => {
    mocks.query.mockReturnValue(page({ items: [], total: 0 }));
    render(list());
    expect(screen.getByRole("region", { name: "Table" }).tabIndex).toBe(0);
  });

  test("shows a tag in a short text as it was typed", () => {
    mocks.query.mockReturnValue(
      page({ items: [{ id: "1", name: "<b>bold</b> & more" }], total: 1 }),
    );
    render(list());
    expect(
      screen.getByRole("link", { name: "<b>bold</b> & more" }),
    ).toBeTruthy();
  });
});
