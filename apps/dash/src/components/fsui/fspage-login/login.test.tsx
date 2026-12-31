import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { FsRequestError } from "fastschema";
import {
  FastSchemaContext,
  type FastSchemaContextType,
} from "fastschema/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { setGlobalLinkComponent } from "../fscommon";

import { LoginPage } from "./login";

const login = vi.fn();
let recovery: string | undefined;
let social: { providers: string[]; provider_labels?: Record<string, string> };
const context = {
  fastschema: {
    state: () => ({}),
    brand: () => ({ name: "FastSchema", logo: "" }),
    auth: () => ({ login }),
    request: () => ({
      baseApiUrl: () => "/api",
      get: () =>
        Promise.resolve({ ...social, local: true, otp: false, recovery }),
    }),
  },
  setAuthUser: () => undefined,
} as unknown as FastSchemaContextType;

const show = async (cli?: string) => {
  render(
    <FastSchemaContext.Provider value={context}>
      <LoginPage
        cli={cli}
        links={{ passwordReset: "/forgot-password" }}
      />
    </FastSchemaContext.Provider>,
  );
  await screen.findByLabelText("Email or username");
};

beforeEach(() => {
  social = { providers: [] };
  setGlobalLinkComponent(({ children, href }) => <a href={href}>{children}</a>);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test("a CLI login says what the user approves", async () => {
  expect.hasAssertions();
  await show("https://example.com/carrier");
  expect(screen.getByText("Sign in to the FastSchema CLI")).toBeDefined();
  expect(
    screen.getByText(/only if you started this login in your terminal/),
  ).toBeDefined();
});

test.each([
  ["", false],
  ["link", true],
  [undefined, true],
])("the link to a new password for recovery %s", async (value, visible) => {
  expect.hasAssertions();
  recovery = value;
  await show();
  const link = screen.queryByText("Forgot your password?");
  expect(link?.getAttribute("href")).toBe(
    visible ? "/forgot-password" : undefined,
  );
});

test.each([
  ["an older server", undefined, ["Login with google", "Login with corp"]],
  [
    "a provider with a label",
    { corp: "ACME iT & more" },
    ["Login with google", "Login with ACME iT & more"],
  ],
])("the login buttons of %s", async (_, provider_labels, names) => {
  expect.hasAssertions();
  social = { providers: ["google", "corp"], provider_labels };
  await show();
  const buttons = screen
    .getAllByRole("button")
    .map((button) => button.textContent);
  expect(buttons.filter((name) => name?.startsWith("Login with"))).toEqual(
    names,
  );
  // The style must not change how a company writes its name.
  const label = provider_labels && screen.getByText(/ACME iT/);
  expect(label?.className ?? "").not.toContain("capitalize");
});

test("too many attempts show how long to wait", async () => {
  expect.hasAssertions();
  login.mockRejectedValue(new FsRequestError("Too many attempts", 429, 2));
  await show();
  vi.useFakeTimers();
  const fill = (label: string, value: string) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  fill("Email or username", "jane");
  fill("Password", "secret-1");
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Login" }));
    await vi.advanceTimersByTimeAsync(0);
  });
  const button = () => screen.getAllByRole<HTMLButtonElement>("button").at(-1)!;
  expect(button().textContent).toContain("Try again in 2 s");
  expect(button().disabled).toBe(true);
  await act(() => vi.advanceTimersByTimeAsync(1000));
  expect(button().textContent).toContain("Try again in 1 s");
  await act(() => vi.advanceTimersByTimeAsync(1000));
  expect(button().textContent).toContain("Login");
  expect(button().disabled).toBe(false);
});

test("a login with empty fields leads to the first wrong one", async () => {
  await show();
  // The check of the fields can take more than a second on a busy computer.
  const slow = { timeout: 10_000 };
  const button = screen.getByRole("button", { name: "Login" });
  button.focus();
  fireEvent.click(button);
  const input = (label: string) => screen.getByLabelText(label);
  await vi.waitFor(
    () => expect(document.activeElement).toBe(input("Email or username")),
    slow,
  );

  fireEvent.change(input("Email or username"), { target: { value: "jane" } });
  fireEvent.submit(button.closest("form")!);
  await vi.waitFor(
    () => expect(document.activeElement).toBe(input("Password")),
    slow,
  );
  expect(login).not.toHaveBeenCalled();
});
