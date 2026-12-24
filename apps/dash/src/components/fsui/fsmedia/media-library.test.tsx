import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { FILE_COLUMNS } from "fastschema";
import {
  FastSchemaContext,
  type FastSchemaContextType,
} from "fastschema/react";
import { useState } from "react";
import { afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";

import { MediaLibrary } from "./media-library";

import type { FsFile } from "fastschema";

const get = vi.fn();
const deleteFiles = vi.fn();
const files = ["a.png", "b.png"].map((name, i) => ({
  id: `f${i}`,
  name,
  type: "image/png",
  size: 5,
  path: name,
  disk: "public",
  url: `https://example.com/${name}`,
}));

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});
beforeEach(() => {
  get.mockReset();
  deleteFiles.mockReset();
  get.mockResolvedValue({
    total: 2,
    last_page: 3,
    current_page: 1,
    items: files,
  });
});
afterEach(cleanup);

const context = {
  fastschema: {
    schema: () => ({ get, definition: () => ({ fields: [] }) }),
    file: () => ({ deleteFiles }),
  },
  setAuthUser: () => undefined,
} as unknown as FastSchemaContextType;

const Page = ({ onPage }: { onPage?: (page: number) => void }) => {
  const [page, setPage] = useState(2);
  const [selected, setSelected] = useState<FsFile[]>([]);
  return (
    <FastSchemaContext.Provider value={context}>
      <MediaLibrary
        page={page}
        onPaginationChange={(next) => {
          setPage(next);
          onPage?.(next);
        }}
        selectionMode="multiple"
        selectedFiles={selected}
        onSelectedFilesChange={setSelected}
      />
    </FastSchemaContext.Provider>
  );
};

test("asks only for the plain columns of a file", async () => {
  render(<Page />);
  await screen.findByText("a.png");
  expect(get.mock.calls[0][0].select).toEqual(FILE_COLUMNS);
  expect(get.mock.calls[0][0].page).toBe(2);
});

test("a search sends one request, for the first page", async () => {
  const onPage = vi.fn();
  render(<Page onPage={onPage} />);
  await screen.findByText("a.png");
  const input = screen.getByLabelText("Search files");
  for (const value of ["a", "a.", "a.p"]) {
    fireEvent.change(input, { target: { value } });
  }
  await vi.waitFor(() => expect(onPage).toHaveBeenCalledWith(1));
  const searches = () =>
    get.mock.calls.map(([options]) => options).filter(({ filter }) => filter);
  await vi.waitFor(() => expect(searches()).not.toHaveLength(0));
  // A second request would follow at once.
  await new Promise((resolve) => setTimeout(resolve, 100));
  expect(searches()).toHaveLength(1);
  expect(searches()[0]).toMatchObject({
    page: 1,
    filter: { name: { $like: "%a.p%" } },
  });
});

test("goes back to the last page when the current one is gone", async () => {
  get.mockResolvedValue({ total: 1, last_page: 1, current_page: 2, items: [] });
  const onPage = vi.fn();
  render(<Page onPage={onPage} />);
  await vi.waitFor(() => expect(onPage).toHaveBeenCalledWith(1));
});

test("shows the reason when the list is refused and keeps the search", async () => {
  get.mockRejectedValue(new Error("Forbidden"));
  render(<Page />);
  expect(await screen.findByText("Forbidden")).toBeDefined();
  expect(screen.getByPlaceholderText(/search for media/i)).toBeDefined();
});

test("shows the details of one selected file, not of several", async () => {
  render(<Page />);
  const tile = await screen.findByRole("button", { name: "a.png" });
  fireEvent.click(tile);
  expect(tile.getAttribute("aria-pressed")).toBe("true");
  expect(screen.getByRole("link", { name: "Open" }).getAttribute("href")).toBe(
    "https://example.com/a.png",
  );
  fireEvent.click(screen.getByRole("button", { name: "b.png" }));
  expect(screen.getByText("2 files selected")).toBeDefined();
});

test("a failed delete loads the list again and clears the selection", async () => {
  deleteFiles.mockRejectedValue(new Error("Disk error"));
  render(<Page />);
  const tile = await screen.findByRole("button", { name: "a.png" });
  fireEvent.click(tile);
  fireEvent.click(screen.getByRole("button", { name: "Delete" }));
  expect(deleteFiles).not.toHaveBeenCalled();

  const calls = get.mock.calls.length;
  const dialog = await screen.findByRole("alertdialog");
  fireEvent.click(within(dialog).getByRole("button", { name: "Delete" }));
  await vi.waitFor(() => expect(get.mock.calls.length).toBe(calls + 1));
  expect(deleteFiles).toHaveBeenCalledWith(["f0"]);
  await vi.waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  expect(
    (await screen.findByRole("button", { name: "a.png" })).getAttribute(
      "aria-pressed",
    ),
  ).toBe("false");
});
