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
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { ChangeEmailDialog } from "./change-email-dialog";

const changeEmail = vi.fn();
const context = {
  fastschema: { auth: () => ({ changeEmail }) },
} as unknown as FastSchemaContextType;

const field = (label: string) => screen.getByLabelText<HTMLInputElement>(label);
const send = (email: string, password: string) => {
  for (const [label, value] of [
    ["New email address", email],
    ["Current password", password],
  ]) {
    fireEvent.change(field(label), { target: { value } });
    fireEvent.blur(field(label));
  }
  fireEvent.click(screen.getByRole("button", { name: "Send link" }));
};

beforeEach(() => {
  changeEmail.mockReset();
  render(
    <FastSchemaContext.Provider value={context}>
      <ChangeEmailDialog />
    </FastSchemaContext.Provider>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Change email address" }));
});
afterEach(cleanup);

test("sends the link and tells where it is", async () => {
  expect.hasAssertions();
  send("new@example.com", "secret");
  await screen.findByText("Check your inbox");
  expect(screen.getByText(/new@example\.com/)).toBeDefined();
  expect(screen.queryByLabelText("Current password")).toBeNull();
  expect(changeEmail).toHaveBeenCalledExactlyOnceWith({
    new_email: "new@example.com",
    current_password: "secret",
  });
});

test("does not send an address that is not valid", async () => {
  expect.hasAssertions();
  send("new", "");
  await screen.findByText("Enter a valid email address");
  await screen.findByText("Current password is required");
  expect(changeEmail).not.toHaveBeenCalled();
});

test("shows the error of the server and keeps the input", async () => {
  expect.hasAssertions();
  changeEmail.mockRejectedValue(
    new FsRequestError("This email address is not available", 400),
  );
  send("new@example.com", "secret");
  await waitFor(() =>
    expect(screen.getByRole("alert").textContent).toBe(
      "This email address is not available",
    ),
  );
  expect(field("New email address").value).toBe("new@example.com");
});
