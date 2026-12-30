import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { FsRequestError } from "fastschema";
import {
  FastSchemaContext,
  type FastSchemaContextType,
} from "fastschema/react";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import { afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";

import { useAppLayoutState } from "@/components/fsui/fslayout";

import { formatSize, missingParts } from "./backup-utils";
import { BackupsPage } from "./backups.lazy";

import type { Backup } from "fastschema";

vi.mock("@tanstack/react-router", async (original) => ({
  ...(await original<object>()),
  createLazyRoute: () => () => ({}),
}));

const FILE = "backup-20260102-030405-0123456789ab.tar.gz.age";
const PASSPHRASE = "a long passphrase";
const backup: Backup = {
  id: "b1",
  file: FILE,
  state: "success",
  error: "",
  created_by: "admin",
  started_at: "2026-01-02T03:04:05Z",
  finished_at: "2026-01-02T03:05:05Z",
  size: 1536,
  rows: 12345,
  tables: 9,
  tables_total: 9,
  not_included: {
    tables: ["other"],
    columns: ["posts.title_old_1"],
    left_out: [{ table: "sessions", reason: "everybody has to sign in" }],
  },
  problems: [],
};
const api = {
  list: vi.fn(),
  create: vi.fn(),
  get: vi.fn(),
  delete: vi.fn(),
  downloadUrl: (id: string) => `http://localhost/api/backup/${id}/download`,
};
const context = {
  fastschema: { backups: () => api },
  setAuthUser: () => undefined,
} as unknown as FastSchemaContextType;

// The layout shows the actions of a page, so it is rendered here as well.
const Header = () => useAppLayoutState((state) => state.pageInfo.actions);

const show = () =>
  render(
    <NuqsTestingAdapter>
      <FastSchemaContext.Provider value={context}>
        <Header />
        <BackupsPage />
      </FastSchemaContext.Provider>
    </NuqsTestingAdapter>,
  );
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();
  };
});
beforeEach(() => {
  for (const mock of [api.list, api.create, api.get, api.delete]) {
    mock.mockReset();
  }
  api.list.mockResolvedValue({ keep: 5, items: [backup] });
});
afterEach(cleanup);

test("says what is not in a backup", async () => {
  expect.hasAssertions();
  show();
  await screen.findByText(
    "Not in it: the content of uploaded files; the rows of sessions; " +
      "tables without a schema: other; columns without a field: posts.title_old_1",
  );
  expect(screen.getByText("1.5 KiB")).toBeDefined();
  expect(screen.getByText("12,345 rows")).toBeDefined();
  expect(missingParts({ ...backup, not_included: null })).toHaveLength(1);
});

test("names the values that cannot be restored", async () => {
  expect.hasAssertions();
  const reason = "has a number that is too large";
  const problem = { table: "items", column: "code", reason, rows: 1 };
  api.list.mockResolvedValue({
    keep: 5,
    items: [
      { ...backup, id: "b2" },
      {
        ...backup,
        problems: [problem, { ...problem, column: "x", rows: 1200 }],
      },
    ],
  });
  show();
  await screen.findByText(`items.code ${reason} (1 row)`);
  expect(screen.getByText(`items.x ${reason} (1,200 rows)`)).toBeDefined();
  expect(screen.getAllByText(/cannot restore some values/)).toHaveLength(1);
});

test("formats sizes", () => {
  expect([0, 1023, 1024, 10_240, 5 * 1024 ** 3].map(formatSize)).toStrictEqual([
    "0 bytes",
    "1023 bytes",
    "1.0 KiB",
    "10 KiB",
    "5.0 GiB",
  ]);
});

test("starts a backup with a passphrase that is typed twice", async () => {
  expect.hasAssertions();
  api.create.mockRejectedValueOnce(
    new FsRequestError("A backup is running already", 409),
  );
  api.create.mockResolvedValue({ ...backup, state: "running" });
  show();
  fireEvent.click(await screen.findByRole("button", { name: "Create" }));
  await screen.findByText(
    "The content of uploaded files is not in the backup.",
  );
  expect(
    screen.getByText("Without the passphrase, nobody can restore the backup."),
  ).toBeDefined();

  type("Passphrase", "short");
  click("Start backup");
  await screen.findByText("Enter at least 12 characters");
  expect(screen.getByText("The passphrases are not the same")).toBeDefined();
  type("Passphrase", PASSPHRASE);
  type("Repeat passphrase", `${PASSPHRASE} `);
  click("Start backup");
  await waitFor(() =>
    expect(screen.queryByText("Enter at least 12 characters")).toBeNull(),
  );
  expect(api.create).not.toHaveBeenCalled();

  type("Repeat passphrase", PASSPHRASE);
  click("Start backup");
  await screen.findByText("A backup is running already");
  click("Start backup");
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(api.create).toHaveBeenLastCalledWith(PASSPHRASE);
  expect(api.list).toHaveBeenCalledTimes(2);

  click("Create");
  const input = await screen.findByLabelText<HTMLInputElement>("Passphrase");
  expect(input.value).toBe("");
});

test("shows the progress until the end", async () => {
  expect.hasAssertions();
  api.list.mockResolvedValueOnce({
    keep: 5,
    items: [{ ...backup, state: "running", tables: 3, not_included: null }],
  });
  show();
  await screen.findByText("3 of 9 tables, 12,345 rows");
  expect(
    screen.getByRole<HTMLButtonElement>("button", { name: "Create" }).disabled,
  ).toBe(true);
  expect(screen.queryByRole("button", { name: `Delete ${FILE}` })).toBeNull();
  await screen.findByText("success", undefined, { timeout: 5000 });
  expect(api.list).toHaveBeenCalledTimes(2);
});

test("shows why a backup has failed and offers no download", async () => {
  expect.hasAssertions();
  api.list.mockResolvedValue({
    keep: 5,
    items: [{ ...backup, state: "failed", error: "the disk is full" }],
  });
  show();
  await screen.findByText("the disk is full");
  expect(screen.queryByRole("button", { name: `Download ${FILE}` })).toBeNull();
});

test("downloads with a link after a look at the session", async () => {
  expect.hasAssertions();
  const clicked = vi
    .spyOn(HTMLAnchorElement.prototype, "click")
    .mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.href).toBe("http://localhost/api/backup/b1/download");
      expect(this.download).toBe(FILE);
    });
  api.get.mockResolvedValueOnce(backup);
  show();
  const button = await screen.findByRole("button", {
    name: `Download ${FILE}`,
  });
  fireEvent.click(button);
  await waitFor(() => expect(clicked).toHaveBeenCalledOnce());

  api.get.mockRejectedValue(new FsRequestError("The backup is gone", 404));
  click(`Download ${FILE}`);
  await waitFor(() => expect(api.list).toHaveBeenCalledTimes(2));
  expect(clicked).toHaveBeenCalledOnce();
  clicked.mockRestore();
});

test("deletes only after a question", async () => {
  expect.hasAssertions();
  api.delete.mockResolvedValue(true);
  show();
  fireEvent.click(
    await screen.findByRole("button", { name: `Delete ${FILE}` }),
  );
  await screen.findByRole("alertdialog");
  expect(api.delete).not.toHaveBeenCalled();
  click("Delete");
  await waitFor(() => expect(api.delete).toHaveBeenCalledExactlyOnceWith("b1"));
});

test.each([
  [403, "You do not have access"],
  [404, "Backups are turned off"],
])("explains the status %s", async (status, title) => {
  expect.hasAssertions();
  api.list.mockRejectedValue(new FsRequestError("No", status));
  show();
  await screen.findByRole("heading", { name: title });
  expect(screen.queryByRole("button", { name: "Create" })).toBeNull();
});
