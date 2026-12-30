import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { FsRequestError } from "fastschema";
import { beforeEach, describe, expect, test, vi } from "vitest";

import { useContentFormHandleStore } from "@/components/fsui/fspage-content-form/use-content-form-handle";

import { HistoryAction } from "./history-action";

import type { SchemaDefinition } from "fastschema";

const api = vi.hoisted(() => ({
  versions: vi.fn(),
  compareVersions: vi.fn(),
  restore: vi.fn(),
  users: vi.fn(),
}));

vi.mock("fastschema/react", async (importOriginal) => {
  const fastschema = {
    schema: (name: string) => (name === "user" ? { get: api.users } : api),
    apiKeys: () => ({ list: async () => ({ items: [] }) }),
  };
  return {
    ...(await importOriginal<object>()),
    useFastSchema: () => ({ fastschema }),
  };
});
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const schemaDef = {
  name: "post",
  fields: [
    { type: "string", name: "title", label: "Title" },
    { type: "text", name: "body", label: "Body" },
  ],
} as unknown as SchemaDefinition;

const version = (number: number, extra: object = {}) => ({
  number,
  action: "update",
  restored_from: 0,
  actor_id: "u1",
  actor_type: "user",
  created_at: "2026-01-02T03:04:05Z",
  ...extra,
});

const onRestored = vi.fn();
const openHistory = () => {
  render(
    <HistoryAction
      schemaDef={schemaDef}
      id="p1"
      onRestored={onRestored}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "History" }));
};
const click = (name: string | RegExp) =>
  act(async () => fireEvent.click(screen.getByRole("button", { name })));
const openRestore = async () => {
  openHistory();
  await screen.findAllByText("jane", { exact: false });
  await click(/^2Changed/);
  await click("Restore...");
};

beforeEach(() => {
  vi.clearAllMocks();
  useContentFormHandleStore.setState({ handle: null });
  api.users.mockResolvedValue({ items: [{ id: "u1", username: "jane" }] });
  api.versions.mockResolvedValue({
    total: 4,
    items: [
      version(4, { action: "restore", restored_from: 2 }),
      version(3, { actor_id: "u2" }),
      version(2),
      version(1, { action: "baseline", actor_id: null, actor_type: "system" }),
    ],
  });
  api.compareVersions.mockResolvedValue({
    changes: {
      title: { old: "Before", new: "Now" },
      body: { old: "Text", new: "" },
    },
    changed: ["title", "body"],
  });
  api.restore.mockResolvedValue({
    version: 4,
    restored: ["title", "body"],
    skipped: [{ field: "pin", reason: "excluded" }],
  });
});

describe("history", () => {
  test.each([
    [{ not_stored: true }, "Fields that versions do not store"],
    [
      { not_stored: true, not_stored_fields: ["body"] },
      "Versions do not store these fields: Body",
    ],
  ])("tells that something else has changed", async (extra, text) => {
    expect.hasAssertions();
    api.compareVersions.mockResolvedValue({
      changes: {},
      changed: [],
      ...extra,
    });
    openHistory();
    await screen.findAllByText("jane", { exact: false });
    await click(/^2Changed/);
    expect(await screen.findByText(text, { exact: false })).toBeTruthy();
    expect(screen.queryByText("No field is different.")).toBeNull();
  });

  test("lists who has saved the versions", async () => {
    expect.hasAssertions();
    openHistory();
    await screen.findByText("Deleted user", { exact: false });
    const rows = within(
      screen.getByRole("list", { name: "Versions" }),
    ).getAllByRole("listitem");
    expect(rows.map((row) => row.textContent)).toEqual([
      expect.stringMatching(/^4Restored from version 2jane.*Newest$/),
      expect.stringMatching(/^3ChangedDeleted user/),
      expect.stringMatching(/^2Changedjane/),
      expect.stringMatching(/^1State before a changeSystem/),
    ]);
  });

  test("loads older versions without showing one twice", async () => {
    expect.hasAssertions();
    api.versions
      .mockResolvedValueOnce({ total: 3, items: [version(3), version(2)] })
      .mockResolvedValueOnce({ total: 3, items: [version(2), version(1)] });
    openHistory();
    fireEvent.click(await screen.findByText("Show older versions"));
    await waitFor(() =>
      expect(screen.getAllByRole("listitem")).toHaveLength(3),
    );
    expect(screen.queryByText("Show older versions")).toBeNull();
  });

  test("says that a role is missing the permission", async () => {
    expect.hasAssertions();
    api.versions.mockRejectedValue(new FsRequestError("Forbidden", 403));
    openHistory();
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("roles");
  });

  test("compares with the version before and with the record", async () => {
    expect.hasAssertions();
    openHistory();
    await screen.findAllByText("jane", { exact: false });
    await click(/^2Changed/);
    expect(api.compareVersions).toHaveBeenLastCalledWith("p1", 1, 2);
    expect(screen.getByRole("list", { name: "Changes" }).textContent).toContain(
      "Before",
    );
    const tab = screen.getByRole("tab", { name: "Changes since then" });
    await act(async () => {
      fireEvent.mouseDown(tab, { button: 0 });
      fireEvent.click(tab);
    });
    expect(api.compareVersions).toHaveBeenLastCalledWith("p1", 2);
  });
});

describe("restore", () => {
  test("shows the result before anything is changed", async () => {
    expect.hasAssertions();
    await openRestore();
    expect(api.restore.mock.calls).toEqual([["p1", 2, { dryRun: true }]]);
    // The value of the record now is the old one.
    const title = screen.getByRole("checkbox", { name: "Title" });
    expect(title.closest("li")?.textContent).toMatch(/Now.*Before/);
    expect(
      screen.getByRole("list", { name: "Not restored" }).textContent,
    ).toContain("versions do not store this field");
  });

  test("restores the selected fields on the version that was shown", async () => {
    expect.hasAssertions();
    await openRestore();
    fireEvent.click(screen.getByRole("checkbox", { name: "Body" }));
    await click("Restore these fields");
    expect(api.restore).toHaveBeenLastCalledWith("p1", 2, {
      fields: ["title"],
      baseVersion: 4,
    });
    expect(onRestored).toHaveBeenCalledOnce();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("shows the changes again if the record has a newer version", async () => {
    expect.hasAssertions();
    await openRestore();
    api.restore.mockRejectedValueOnce(
      new FsRequestError("changed", 409, undefined, {
        code: "version_conflict",
        data: { version: 5 },
      }),
    );
    await click("Restore these fields");
    expect(screen.getByRole("alert").textContent).toContain(
      "changed meanwhile",
    );
    await waitFor(() => expect(api.restore).toHaveBeenCalledTimes(3));
    expect(onRestored).not.toHaveBeenCalled();
  });

  test("needs a form without unsaved changes", async () => {
    expect.hasAssertions();
    useContentFormHandleStore.setState({
      handle: {
        isDirty: true,
        isSubmitting: false,
        canSubmit: true,
        reset: () => undefined,
      },
    });
    openHistory();
    await screen.findAllByText("jane", { exact: false });
    await click(/^2Changed/);
    const button = screen.getByRole<HTMLButtonElement>("button", {
      name: "Restore...",
    });
    expect(button.disabled).toBe(true);
    expect(screen.getByText(/Save or discard your changes/)).toBeDefined();
  });
});
