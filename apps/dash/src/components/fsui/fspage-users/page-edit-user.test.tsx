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
import { useState } from "react";
import { afterEach, beforeAll, expect, test, vi } from "vitest";

import { useAppLayoutState } from "@/components/fsui/fslayout";

import { initializeFieldRenderers } from "../fspage-content-form/fields-v2";

import { UserEditPage } from "./page-edit-user";

import type { SchemaDefinition, User } from "fastschema";

vi.mock("./_components/profile-image", () => ({ ProfileImage: () => null }));

const field = (name: string, type = "string") => ({
  name,
  type,
  label: name,
  optional: true,
});
const schemaDef = {
  name: "user",
  namespace: "users",
  label_field: "username",
  primary_field: "id",
  fields: [
    field("username"),
    field("email"),
    field("password"),
    ...["first_name", "last_name", "bio", "provider", "provider_id"].map(
      (name) => field(name),
    ),
    field("provider_username"),
    field("provider_issuer"),
    field("active", "bool"),
    field("nickname"),
  ],
} as unknown as SchemaDefinition;

const context = {
  fastschema: {
    schema: () => ({ definition: () => schemaDef }),
    state: () => ({ appConfig: { schemas: [schemaDef] } }),
  },
  setAuthUser: () => undefined,
} as unknown as FastSchemaContextType;

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  initializeFieldRenderers();
});
afterEach(cleanup);

// Like the page, which loads the user again after a save.
const Page = ({ onSubmit }: { onSubmit: (data: unknown) => Promise<void> }) => {
  const [user, setUser] = useState({
    id: "u1",
    username: "jane.doe",
    email: "a@example.com",
    provider_issuer: "https://login.example.com",
    active: true,
  } as User);
  return (
    <FastSchemaContext.Provider value={context}>
      <UserEditPage
        schemaDef={schemaDef}
        initialData={user}
        onSubmit={async (data) => {
          await onSubmit(data);
          setUser({ ...user, ...data } as User);
        }}
      />
    </FastSchemaContext.Provider>
  );
};

const show = (onSubmit: (data: unknown) => Promise<void>) =>
  render(<Page onSubmit={onSubmit} />);

const input = (name: string) =>
  document.querySelector<HTMLInputElement>(`input[name="${name}"]`)!;

test("the form has the issuer of an account", () => {
  show(vi.fn());
  expect(input("provider_issuer")).toBeDefined();
  expect(input("provider_issuer").value).toBe("https://login.example.com");
});

test("a refused save keeps the input and the unsaved state", async () => {
  const onSubmit = vi.fn().mockRejectedValue(new Error("Email is taken"));
  show(onSubmit);
  fireEvent.change(input("email"), { target: { value: "b@example.com" } });
  fireEvent.submit(document.querySelector("form")!);
  await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
  await waitFor(() =>
    expect(useAppLayoutState.getState().pageInfo.hasUnsavedChanges).toBe(true),
  );
  expect(input("email").value).toBe("b@example.com");
});

test("a value that the server refuses is marked at its input", async () => {
  const message = "nickname must have at most 5 characters";
  const onSubmit = vi.fn().mockRejectedValue(
    new FsRequestError(message, 422, undefined, {
      code: "VALIDATION_FAILED",
      data: { fields: [{ field: "nickname", rule: "max_length", message }] },
    }),
  );
  show(onSubmit);
  fireEvent.change(input("nickname"), { target: { value: "Too long" } });
  fireEvent.submit(document.querySelector("form")!);
  expect(await screen.findByText(message)).toBeDefined();
  await waitFor(() => expect(document.activeElement).toBe(input("nickname")));
  fireEvent.change(input("nickname"), { target: { value: "Short" } });
  await waitFor(() => expect(screen.queryByText(message)).toBeNull());
});

test("a second change after a save counts as unsaved again", async () => {
  const isUnsaved = () =>
    useAppLayoutState.getState().pageInfo.hasUnsavedChanges;
  const onSubmit = vi.fn().mockResolvedValue(undefined);
  show(onSubmit);
  fireEvent.change(input("first_name"), { target: { value: "One" } });
  await waitFor(() => expect(isUnsaved()).toBe(true));
  fireEvent.submit(document.querySelector("form")!);
  await waitFor(() => expect(isUnsaved()).toBe(false));
  expect(input("first_name").value).toBe("One");
  fireEvent.change(input("first_name"), { target: { value: "Two" } });
  await waitFor(() => expect(isUnsaved()).toBe(true));
});

test("a new password has to be repeated", async () => {
  const onSubmit = vi.fn().mockResolvedValue(undefined);
  show(onSubmit);
  fireEvent.change(input("password"), { target: { value: "secret-1" } });
  fireEvent.blur(input("password"));
  expect(await screen.findByText("Passwords do not match")).toBeDefined();
  fireEvent.change(input("password_confirmation"), {
    target: { value: "secret-1" },
  });
  await waitFor(() =>
    expect(screen.queryByText("Passwords do not match")).toBeNull(),
  );
  fireEvent.submit(document.querySelector("form")!);
  await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
  expect(onSubmit.mock.calls[0][0]).toMatchObject({ password: "secret-1" });
  expect(onSubmit.mock.calls[0][0]).not.toHaveProperty("password_confirmation");
});
