import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import {
  FastSchemaContext,
  type FastSchemaContextType,
} from "fastschema/react";
import { afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";

import { AssignedRoleUsers } from "./_components/assigned-users";

vi.mock("./context", () => ({
  useRoleEditContext: () => ({ initialData: { id: "r1" } }),
}));

const get = vi.fn();
const context = {
  fastschema: {
    schema: () => ({ get, definition: () => ({ fields: [] }) }),
  },
  setAuthUser: () => undefined,
} as unknown as FastSchemaContextType;

const show = () =>
  render(
    <FastSchemaContext.Provider value={context}>
      <AssignedRoleUsers />
    </FastSchemaContext.Provider>,
  );

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});
beforeEach(() => {
  get.mockReset();
});
afterEach(cleanup);

test("shows why the users could not be loaded", async () => {
  get.mockRejectedValue(new Error("Forbidden"));
  show();
  expect(await screen.findByText("Forbidden")).toBeDefined();
  expect(screen.queryByText("No users assigned to this role.")).toBeNull();
});

test("a search starts at the first page", async () => {
  get.mockResolvedValue({
    total: 9,
    last_page: 2,
    items: [{ id: "u1", username: "user01" }],
  });
  show();
  fireEvent.click(await screen.findByRole("button", { name: "Next" }));
  await vi.waitFor(() => expect(get.mock.lastCall?.[0].page).toBe(2));
  fireEvent.change(screen.getByPlaceholderText("Search assigned users..."), {
    target: { value: "user01" },
  });
  await vi.waitFor(() =>
    expect(get.mock.lastCall?.[0]).toMatchObject({
      page: 1,
      filter: { $or: expect.anything() },
    }),
  );
});
