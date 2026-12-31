import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { FsRequestError } from "fastschema";
import {
  FastSchemaContext,
  type FastSchemaContextType,
} from "fastschema/react";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import { afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";

import { useAppLayoutState } from "@/components/fsui/fslayout";

import { ApiKeysPage } from "./api-keys.lazy";

vi.mock("@tanstack/react-router", async (original) => ({
  ...(await original<object>()),
  createLazyRoute: () => () => ({}),
  Link: ({ to, search: _, ...props }: { to: string; search?: object }) => (
    <a
      href={to}
      {...props}
    />
  ),
}));

const KEY = `fsk_abcdefghijkl_${"A".repeat(43)}`;
const apiKey = {
  id: "k1",
  name: "Nightly import",
  key_id: "abcdefghijkl",
  status: "active",
  role_ids: ["r1", "r2", "gone"],
  roles: [
    { id: "r1", name: "Editor", root: false },
    { id: "r2", name: "Promoted", root: true },
  ],
  created_by: "u1",
  creator: { id: "u1", username: "jane" },
  created_at: "2026-01-01T00:00:00Z",
  expires_at: "2099-01-01T00:00:00Z",
  revoked_at: null,
  last_used_at: null,
  last_used_ip: "",
};
const list = vi.fn();
const create = vi.fn();
const revoke = vi.fn();
const roles = vi.fn();
const appConfig: { mcp?: boolean } = {};
const context = {
  fastschema: {
    apiKeys: () => ({ list, create, revoke }),
    schema: () => ({ get: roles }),
    state: () => ({ appConfig }),
  },
  setAuthUser: () => undefined,
} as unknown as FastSchemaContextType;

// The layout shows the actions of a page, so it is rendered here as well.
const Header = () => useAppLayoutState((state) => state.pageInfo.actions);

const show = async () => {
  render(
    <NuqsTestingAdapter>
      <FastSchemaContext.Provider value={context}>
        <Header />
        <ApiKeysPage />
      </FastSchemaContext.Provider>
    </NuqsTestingAdapter>,
  );
  await waitFor(() =>
    expect(list).toHaveBeenCalledWith({ page: 1, limit: 20 }),
  );
};

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();
  };
});
beforeEach(() => {
  for (const mock of [list, create, revoke, roles]) mock.mockReset();
  list.mockResolvedValue({
    total: 1,
    last_page: 1,
    max_lifetime: 365,
    items: [apiKey],
  });
  roles.mockResolvedValue({
    last_page: 1,
    items: [
      { id: "r0", name: "Admin", root: true },
      { id: "r1", name: "Editor", root: false },
    ],
  });
});
afterEach(cleanup);

test("lists the keys with the roles that count", async () => {
  expect.hasAssertions();
  await show();
  await screen.findByText("Nightly import");
  const row = screen.getAllByRole("row")[1];
  for (const text of ["active", "jane", "never", "Editor", "1 deleted"]) {
    expect(within(row).getByText(text)).toBeDefined();
  }
  expect(within(row).getByText("Promoted").className).toContain("line-through");
});

test("creates a key, shows it once and offers no root role", async () => {
  expect.hasAssertions();
  create.mockResolvedValue({ ...apiKey, key: KEY });
  await show();
  fireEvent.click(await screen.findByRole("button", { name: "Create" }));
  const editor = await screen.findByRole("checkbox", { name: "Editor" });
  expect(screen.queryByRole("checkbox", { name: "Admin" })).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: "Create key" }));
  await screen.findByText("Enter a name");
  await screen.findByText("Select at least one role");
  expect(create).not.toHaveBeenCalled();

  fireEvent.change(screen.getByLabelText("Name"), {
    target: { value: " CI " },
  });
  fireEvent.click(editor);
  const before = Date.now();
  fireEvent.click(screen.getByRole("button", { name: "Create key" }));
  const shown = await screen.findByLabelText<HTMLInputElement>("API key");
  expect(shown.value).toBe(KEY);

  const { expires_at, ...data } = create.mock.calls[0][0];
  expect(data).toStrictEqual({ name: "CI", role_ids: ["r1"] });
  const days = (expires_at.getTime() - before) / (24 * 60 * 60 * 1000);
  expect(Math.round(days)).toBe(90);

  fireEvent.keyDown(shown, { key: "Escape" });
  expect(screen.getByLabelText("API key")).toBeDefined();
  expect(list).toHaveBeenCalledTimes(1);
  fireEvent.click(
    screen.getByRole("button", { name: "I have stored the key" }),
  );
  await waitFor(() => expect(list).toHaveBeenCalledTimes(2));
  expect(screen.queryByLabelText("API key")).toBeNull();
});

test("selects the key when the browser has no clipboard", async () => {
  expect.hasAssertions();
  create.mockResolvedValue({ ...apiKey, key: KEY });
  await show();
  fireEvent.click(await screen.findByRole("button", { name: "Create" }));
  fireEvent.click(await screen.findByRole("checkbox", { name: "Editor" }));
  fireEvent.change(screen.getByLabelText("Name"), { target: { value: "CI" } });
  fireEvent.click(screen.getByRole("button", { name: "Create key" }));
  fireEvent.click(await screen.findByRole("button", { name: "Copy" }));
  await screen.findByText(/The key is selected/);
  const input = screen.getByLabelText<HTMLInputElement>("API key");
  expect(input.selectionEnd).toBe(KEY.length);
});

test.each([true, undefined])(
  "shows how an AI client connects if the server allows it: %s",
  async (mcp) => {
    expect.hasAssertions();
    appConfig.mcp = mcp;
    create.mockResolvedValue({ ...apiKey, key: KEY });
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
    await show();
    fireEvent.click(await screen.findByRole("button", { name: "Create" }));
    fireEvent.click(await screen.findByRole("checkbox", { name: "Editor" }));
    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "CI" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create key" }));
    await screen.findByLabelText("API key");
    const copy = screen.queryByRole("button", { name: "Copy configuration" });
    expect(!!copy).toBe(!!mcp);
    if (copy) {
      fireEvent.click(copy);
      await waitFor(() => expect(copy.textContent).toBe("Copied"));
      expect(JSON.parse(writeText.mock.calls[0][0])).toStrictEqual({
        mcpServers: {
          fastschema: {
            type: "http",
            url: `${globalThis.location.origin}/api/mcp`,
            headers: { Authorization: `Bearer ${KEY}` },
          },
        },
      });
    }
    vi.unstubAllGlobals();
    delete appConfig.mcp;
  },
);

test("shows the error of the server in the form", async () => {
  expect.hasAssertions();
  create.mockRejectedValue(new FsRequestError("The role is unknown", 422));
  await show();
  fireEvent.click(await screen.findByRole("button", { name: "Create" }));
  fireEvent.click(await screen.findByRole("checkbox", { name: "Editor" }));
  fireEvent.change(screen.getByLabelText("Name"), { target: { value: "CI" } });
  fireEvent.click(screen.getByRole("button", { name: "Create key" }));
  await screen.findByText("The role is unknown");
  expect(screen.getByLabelText<HTMLInputElement>("Name").value).toBe("CI");
});

test("revokes a key after a question", async () => {
  expect.hasAssertions();
  revoke.mockResolvedValue({ ...apiKey, status: "revoked" });
  await show();
  const menu = await screen.findByRole("button", {
    name: "Open menu of Nightly import",
  });
  fireEvent.keyDown(menu, { key: "Enter" });
  fireEvent.click(await screen.findByRole("menuitem", { name: "Revoke" }));
  expect(revoke).not.toHaveBeenCalled();
  fireEvent.click(await screen.findByRole("button", { name: "Revoke" }));
  await waitFor(() => expect(list).toHaveBeenCalledTimes(2));
  expect(revoke).toHaveBeenCalledExactlyOnceWith("k1");
});

test.each([
  ["Forbidden", "You do not have access"],
  ["API keys are disabled", "API keys are turned off"],
])("explains the answer %s", async (message, title) => {
  expect.hasAssertions();
  list.mockRejectedValue(new FsRequestError(message, 403));
  await show();
  await screen.findByText(title);
  expect(screen.queryByRole("button", { name: "Create" })).toBeNull();
});

test("sorts the roles itself, because the server cannot sort them by name", async () => {
  expect.hasAssertions();
  roles.mockImplementation(({ sort, page }: { sort: string; page: number }) =>
    sort === "id"
      ? Promise.resolve({
          last_page: 2,
          items: [
            {
              id: `r${page}`,
              name: page === 1 ? "Writer" : "Editor",
              root: false,
            },
          ],
        })
      : Promise.reject(new Error(`column "${sort}" is not sortable`)),
  );
  await show();
  fireEvent.click(screen.getByRole("button", { name: "Create" }));
  await screen.findByRole("checkbox", { name: "Writer" });
  const [editor, writer] = ["Editor", "Writer"].map((name) =>
    screen.getByRole("checkbox", { name }),
  );
  expect(
    editor.compareDocumentPosition(writer) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
});
