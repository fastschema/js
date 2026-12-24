import {
  act,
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
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { ChangePasswordForm } from "./change-password-form";

const changePassword = vi.fn();
const onChanged = vi.fn();
const context = {
  fastschema: { auth: () => ({ changePassword }) },
} as unknown as FastSchemaContextType;

const field = (label: string) => screen.getByLabelText<HTMLInputElement>(label);
const fill = (current: string, next: string, repeated = next) => {
  for (const [label, value] of [
    ["Current password", current],
    ["New password", next],
    ["Confirm new password", repeated],
  ]) {
    fireEvent.change(field(label), { target: { value } });
    fireEvent.blur(field(label));
  }
};
const button = () => screen.getByRole<HTMLButtonElement>("button");

beforeEach(() => {
  changePassword.mockReset();
  onChanged.mockReset();
  render(
    <FastSchemaContext.Provider value={context}>
      <ChangePasswordForm
        username="jane"
        onChanged={onChanged}
      />
    </FastSchemaContext.Provider>,
  );
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

test("sends the passwords and reports the change", async () => {
  expect.hasAssertions();
  changePassword.mockResolvedValue(true);
  fill("123", "new-secret");
  fireEvent.click(button());
  await waitFor(() => expect(onChanged).toHaveBeenCalledTimes(1));
  expect(changePassword).toHaveBeenCalledExactlyOnceWith({
    current_password: "123",
    new_password: "new-secret",
    confirm_password: "new-secret",
  });
});

test("empty fields are reported when the form is sent", async () => {
  expect.hasAssertions();
  fireEvent.click(button());
  await waitFor(() =>
    expect(document.activeElement).toBe(field("Current password")),
  );
  for (const label of ["Current password", "New password"]) {
    expect(field(label).getAttribute("aria-invalid")).toBe("true");
  }
  expect(changePassword).not.toHaveBeenCalled();
});

test("does not send passwords that differ or are too short", async () => {
  expect.hasAssertions();
  fill("123", "new-secret", "other-secret");
  await expect(
    screen.findByText("Passwords do not match"),
  ).resolves.toBeDefined();
  fireEvent.click(button());
  fill("123", "short");
  await expect(
    screen.findByText("Password must be at least 6 characters"),
  ).resolves.toBeDefined();
  fireEvent.click(button());
  expect(changePassword).not.toHaveBeenCalled();
});

test("shows the error of the server and keeps the input", async () => {
  expect.hasAssertions();
  changePassword.mockRejectedValue(
    new FsRequestError("The current password is wrong", 422),
  );
  fill("bad", "new-secret");
  fireEvent.click(button());
  const alert = await screen.findByRole("alert");
  expect(alert.textContent).toContain("The current password is wrong");
  expect(field("New password").value).toBe("new-secret");
  expect(button().disabled).toBe(false);
  expect(onChanged).not.toHaveBeenCalled();
});

test("too many attempts show how long to wait", async () => {
  expect.hasAssertions();
  changePassword.mockRejectedValue(
    new FsRequestError("Too many attempts", 429, 1),
  );
  fill("bad", "new-secret");
  vi.useFakeTimers();
  await act(async () => {
    fireEvent.click(button());
    await vi.advanceTimersByTimeAsync(0);
  });
  expect(button().textContent).toBe("Try again in 1 s");
  expect(button().disabled).toBe(true);
  await act(() => vi.advanceTimersByTimeAsync(1000));
  expect(button().textContent).toBe("Change password");
  expect(button().disabled).toBe(false);
});
