import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import {
  FastSchemaContext,
  type FastSchemaContextType,
} from "fastschema/react";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import { afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";

import { ActivityPage } from "./activity.lazy";

import type { ReactNode } from "react";

vi.mock("@tanstack/react-router", () => ({
  createLazyRoute: () => () => ({}),
  Link: ({ children, to }: { children: ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
}));

const USER_ID = "01a2a621-0000-7000-8000-000000000001";
const request = vi.fn();
const users = vi.fn();
const keys = vi.fn();
const context = {
  fastschema: {
    request: () => ({ get: request }),
    schema: () => ({ get: users }),
    apiKeys: () => ({ list: keys }),
  },
  setAuthUser: () => undefined,
} as unknown as FastSchemaContextType;

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();
  };
});
beforeEach(() => {
  request.mockReset();
  users.mockReset();
  users.mockResolvedValue({ items: [{ id: USER_ID, username: "jane" }] });
  request.mockResolvedValue({
    total: 1,
    last_page: 1,
    items: [
      {
        id: "1",
        actor_id: USER_ID,
        actor_type: "user",
        action: "update",
        schema_name: "post",
        record_id: "7",
      },
    ],
  });
});
afterEach(cleanup);

const show = (search = "") => {
  const onUrlUpdate = vi.fn();
  render(
    <NuqsTestingAdapter
      searchParams={search}
      onUrlUpdate={onUrlUpdate}
    >
      <FastSchemaContext.Provider value={context}>
        <ActivityPage />
      </FastSchemaContext.Provider>
    </NuqsTestingAdapter>,
  );
  return onUrlUpdate;
};

test("shows who did it, and reads the filters from the URL", async () => {
  expect.hasAssertions();
  show(`?schema=post&actor=${USER_ID}`);
  expect(await screen.findByRole("link", { name: "jane" })).toBeDefined();
  expect(request.mock.calls[0][0]).toBe(
    `/tool/activity?page=1&limit=20&schema=post&actor=${USER_ID}`,
  );
  expect(screen.getByLabelText<HTMLInputElement>("Schema").value).toBe("post");
  expect(screen.getByLabelText<HTMLInputElement>("User").value).toBe("jane");
});

test("finds a user by name and puts the ID in the URL", async () => {
  expect.hasAssertions();
  const onUrlUpdate = show();
  fireEvent.change(screen.getByLabelText("User"), {
    target: { value: "jane" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Apply" }));
  await vi.waitFor(() =>
    expect(onUrlUpdate.mock.lastCall?.[0].queryString).toContain(
      `actor=${USER_ID}`,
    ),
  );
});

test("says when no user has the name", async () => {
  expect.hasAssertions();
  show();
  await screen.findByText("jane");
  users.mockResolvedValue({ items: [] });
  fireEvent.change(screen.getByLabelText("User"), { target: { value: "jo" } });
  fireEvent.click(screen.getByRole("button", { name: "Apply" }));
  expect(
    await screen.findByText("No user has this name or email"),
  ).toBeDefined();
});

test("shows an error of the server and loads again", async () => {
  expect.hasAssertions();
  request.mockRejectedValueOnce(new Error("Database is locked"));
  show();
  expect(await screen.findByText("Database is locked")).toBeDefined();
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(await screen.findByText("jane")).toBeDefined();
});

test("names the API key of a change and filters by the kind of actor", async () => {
  expect.hasAssertions();
  const keyId = "01a2a621-0000-7000-8000-0000000000aa";
  request.mockResolvedValue({
    total: 1,
    last_page: 1,
    items: [
      {
        id: "1",
        actor_id: keyId,
        actor_type: "api_key",
        action: "create",
        schema_name: "_api_key",
        record_id: "7",
      },
    ],
  });
  keys.mockResolvedValue({ items: [{ id: keyId, name: "Nightly import" }] });
  show(`?actor_type=api_key&actor=${keyId}`);
  expect(
    await screen.findByRole("link", { name: "API key Nightly import" }),
  ).toBeDefined();
  expect(request.mock.calls[0][0]).toBe(
    `/tool/activity?page=1&limit=20&actor=${keyId}&actor_type=api_key`,
  );
  expect(screen.getByLabelText("Done by").textContent).toBe("API key");
  expect(screen.getAllByRole("link")).toHaveLength(1);
});
