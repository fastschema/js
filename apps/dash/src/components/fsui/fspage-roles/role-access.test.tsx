import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import {
  FastSchemaContext,
  type FastSchemaContextType,
} from "fastschema/react";
import { afterEach, beforeAll, expect, test, vi } from "vitest";

import { ResourcePicker } from "./_components/resource-picker";
import { RoleFields } from "./_components/role-fields";
import { UserItem } from "./_components/user-item";
import { RoleEditProvider } from "./context";

import type { Role, User } from "fastschema";

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();
  };
});
afterEach(cleanup);

test("removing a user from a role asks first", () => {
  const onRemove = vi.fn();
  render(
    <UserItem
      user={{ id: "u1", username: "jane" } as unknown as User}
      onRemove={onRemove}
    />,
  );
  const remove = () =>
    fireEvent.click(screen.getByRole("button", { name: /^Remove jane/ }));
  remove();
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(onRemove).not.toHaveBeenCalled();
  remove();
  fireEvent.click(screen.getByRole("button", { name: "Remove" }));
  expect(onRemove).toHaveBeenCalledWith("u1");
});

test("root privileges are given only after a confirmation", () => {
  render(
    <RoleEditProvider
      initialData={{ id: "r1", name: "Editor", root: false } as unknown as Role}
      onSubmit={vi.fn()}
    >
      <RoleFields />
    </RoleEditProvider>,
  );
  const root = () => screen.getByRole("switch", { hidden: true });
  fireEvent.click(root());
  expect(root().getAttribute("aria-checked")).toBe("false");
  fireEvent.click(screen.getByRole("button", { name: "Give root privileges" }));
  expect(root().getAttribute("aria-checked")).toBe("true");
});

test("a search opens the groups, and a whole group can be picked", () => {
  const onSelect = vi.fn();
  const list = { id: "api.content.post.list", name: "list" };
  const group = (id: string, child: object) => ({
    id,
    name: id,
    group: true,
    resources: [child],
  });
  const resources = [
    group("api", group("api.content", group("api.content.post", list))),
  ];
  const context = {
    fastschema: { state: () => ({ appConfig: { resources } }) },
    setAuthUser: () => undefined,
  } as unknown as FastSchemaContextType;
  render(
    <FastSchemaContext.Provider value={context}>
      <ResourcePicker
        trigger={<button>Add</button>}
        selectedResources={[]}
        onSelect={onSelect}
      />
    </FastSchemaContext.Provider>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Add" }));
  expect(screen.queryByText("api.content.post.list")).toBeNull();
  fireEvent.change(screen.getByLabelText("Search resources"), {
    target: { value: "post" },
  });
  expect(screen.getByText("api.content.post.list")).toBeDefined();
  fireEvent.click(screen.getByText("api.content.post.*"));
  fireEvent.click(screen.getByRole("button", { name: "Add Selected" }));
  expect(onSelect).toHaveBeenCalledWith(["api.content.post.*"]);
});
