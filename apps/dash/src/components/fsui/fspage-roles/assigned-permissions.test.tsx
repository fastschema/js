import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";

import { useContentFormHandleStore } from "../fspage-content-form/use-content-form-handle";

import { AssignedRolePermissions } from "./_components/assigned-permissions";
import { RoleEditProvider, useRoleEditContext } from "./context";

import type { Role } from "fastschema";

// The picker needs the SDK provider; these tests cover the assigned list.
vi.mock("./_components/resource-picker", () => ({
  ResourcePicker: () => null,
}));

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

const role = {
  id: "r1",
  name: "Editor",
  permissions: [
    { resource: "tag.list", value: "allow", modifier: "1 == 2" },
    { resource: "tag.delete", value: "deny", modifier: null },
    { resource: "tag.update", value: "1 == 1", modifier: null },
  ],
} as unknown as Role;

const AddButton = () => {
  const { addPermission } = useRoleEditContext();
  return <button onClick={() => addPermission("tag.create")}>add</button>;
};

const handle = () => useContentFormHandleStore.getState().handle;
const row = (resource: string) => screen.getByRole("group", { name: resource });
const pick = (resource: string, mode: string) =>
  fireEvent.click(
    [...row(resource).querySelectorAll("button")].find(
      (b) => b.textContent === mode,
    )!,
  );
const checked = (resource: string) =>
  row(resource).querySelector('[data-state="on"]')?.textContent;

const setup = async () => {
  const onSubmit = vi.fn();
  render(
    <RoleEditProvider
      initialData={role}
      onSubmit={onSubmit}
    >
      <AssignedRolePermissions />
      <AddButton />
    </RoleEditProvider>,
  );
  await waitFor(() => expect(handle()).not.toBeNull());
  expect(handle()?.isDirty).toBe(false);
  const submit = () =>
    fireEvent.submit(document.querySelector("#content-form")!);
  return { onSubmit, submit };
};

beforeEach(() => useContentFormHandleStore.getState().setHandle(null));
afterEach(cleanup);

test("shows whether a permission is allow, deny or a rule", async () => {
  await setup();
  expect(checked("tag.list")).toBe("Allow");
  expect(checked("tag.delete")).toBe("Deny");
  expect(checked("tag.update")).toBe("Rule");
  expect(screen.getByLabelText("Rule for tag.update")).toHaveProperty(
    "value",
    "1 == 1",
  );
});

test("a rule alone can be saved and is stored in value", async () => {
  const { onSubmit, submit } = await setup();
  pick("tag.delete", "Rule");
  fireEvent.change(screen.getByLabelText("Rule for tag.delete"), {
    target: { value: "false" },
  });
  await waitFor(() => expect(handle()?.isDirty).toBe(true));
  expect(handle()?.canSubmit).toBe(true);
  submit();
  await waitFor(() => expect(onSubmit).toHaveBeenCalled());
  expect(onSubmit.mock.calls[0][0].permissions).toEqual([
    { resource: "tag.list", value: "allow", modifier: "1 == 2" },
    { resource: "tag.delete", value: "false", modifier: null },
    { resource: "tag.update", value: "1 == 1", modifier: null },
  ]);
});

test("adding and removing count as changes, and Discard restores the list", async () => {
  await setup();
  fireEvent.click(screen.getByText("add"));
  await waitFor(() => expect(handle()?.isDirty).toBe(true));
  expect(row("tag.create")).toBeDefined();
  fireEvent.click(screen.getByLabelText("Remove tag.delete"));
  await waitFor(() =>
    expect(screen.queryByRole("group", { name: "tag.delete" })).toBeNull(),
  );
  handle()?.reset();
  await waitFor(() => expect(handle()?.isDirty).toBe(false));
  expect(row("tag.delete")).toBeDefined();
  expect(screen.queryByRole("group", { name: "tag.create" })).toBeNull();
});

test("an empty rule blocks saving instead of becoming allow", async () => {
  const { onSubmit, submit } = await setup();
  pick("tag.delete", "Rule");
  await waitFor(() => expect(handle()?.canSubmit).toBe(false));
  submit();
  await new Promise((r) => setTimeout(r, 20));
  expect(onSubmit).not.toHaveBeenCalled();
  pick("tag.delete", "Deny");
  await waitFor(() => expect(handle()?.canSubmit).toBe(true));
});

test("a stored modifier is marked as not enforced and moves only on click", async () => {
  const { onSubmit, submit } = await setup();
  expect(row("tag.list").textContent).toContain("not enforced");
  fireEvent.click(screen.getByText("Use as rule"));
  await waitFor(() => expect(checked("tag.list")).toBe("Rule"));
  submit();
  await waitFor(() => expect(onSubmit).toHaveBeenCalled());
  expect(onSubmit.mock.calls[0][0].permissions[0]).toEqual({
    resource: "tag.list",
    value: "1 == 2",
    modifier: null,
  });
});
