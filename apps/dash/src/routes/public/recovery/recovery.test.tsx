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
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { setGlobalLinkComponent } from "@/components/fsui/fscommon";

import { Activate } from "./activate";
import { ConfirmEmail } from "./confirm-email";
import { ForgotPasswordPage } from "./forgot-password";
import { ResetPassword } from "./reset-password";

import type { ReactNode } from "react";

const { navigate } = vi.hoisted(() => ({ navigate: vi.fn() }));
vi.mock("@tanstack/react-router", async (original) => ({
  ...(await original<object>()),
  useNavigate: () => navigate,
  Link: ({ to, children }: { to: string; children: ReactNode }) => (
    <a href={to}>{children}</a>
  ),
}));

const activate = vi.fn();
const resendActivationLink = vi.fn();
const confirmEmail = vi.fn();
const me = vi.fn();
const setAuthUser = vi.fn();
const recover = vi.fn();
const recoverCheck = vi.fn();
const resetPassword = vi.fn();
const logout = vi.fn();
let recovery: string | undefined;
let authUser: object | undefined;

const show = (page: ReactNode) => {
  const context = {
    fastschema: {
      state: () => ({ authUser }),
      brand: () => ({ name: "FastSchema", logo: "" }),
      auth: () => ({
        activate,
        resendActivationLink,
        confirmEmail,
        me,
        recover,
        recoverCheck,
        resetPassword,
      }),
      logout,
      request: () => ({
        get: () =>
          Promise.resolve({ providers: [], local: true, otp: false, recovery }),
      }),
    },
    setAuthUser,
  } as unknown as FastSchemaContextType;
  render(
    <FastSchemaContext.Provider value={context}>
      {page}
    </FastSchemaContext.Provider>,
  );
};

const fill = (label: string, value: string) => {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
  fireEvent.blur(screen.getByLabelText(label));
};
const click = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));
const setPassword = async () => {
  await screen.findByLabelText("New password");
  fill("New password", "new-secret");
  fill("Confirm new password", "new-secret");
  click("Change password");
};
const passwords = {
  password: "new-secret",
  password_confirmation: "new-secret",
};

beforeEach(() => {
  recovery = "link";
  authUser = undefined;
  for (const mock of [
    confirmEmail,
    me,
    setAuthUser,
    activate,
    resendActivationLink,
    navigate,
    recover,
    recoverCheck,
    resetPassword,
    logout,
  ]) {
    mock.mockReset();
    mock.mockResolvedValue(true);
  }
  setGlobalLinkComponent(({ children, href }) => <a href={href}>{children}</a>);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("forgot password", () => {
  test("sends a link, and does not tell if the account exists", async () => {
    expect.hasAssertions();
    recover.mockResolvedValue({ activation: "sent" });
    show(<ForgotPasswordPage />);
    await screen.findByLabelText("Email");
    fill("Email", "jane@example.com");
    click("Send");
    await screen.findByText(/^If an account uses jane@example.com, a link/);
    expect(recover).toHaveBeenCalledExactlyOnceWith("jane@example.com");

    click("Use a different email");
    expect(screen.getByLabelText<HTMLInputElement>("Email").value).toBe("");
  });

  test("an invalid email is not sent", async () => {
    expect.hasAssertions();
    show(<ForgotPasswordPage />);
    await screen.findByLabelText("Email");
    fill("Email", "jane");
    click("Send");
    await screen.findByText("Enter a valid email address");
    expect(recover).not.toHaveBeenCalled();
  });

  test("a one-time code allows to choose a password", async () => {
    expect.hasAssertions();
    recovery = "otp";
    recover.mockResolvedValue({ activation: "sent", session_id: "s1" });
    recoverCheck.mockRejectedValueOnce(new FsRequestError("Wrong code", 400));
    show(<ForgotPasswordPage />);
    await screen.findByLabelText("Email");
    fill("Email", "jane@example.com");
    click("Send");

    await screen.findByLabelText("One-time code");
    fill("One-time code", "111111");
    click("Continue");
    await screen.findByText("Wrong code");
    fill("One-time code", " 123456 ");
    click("Continue");

    await setPassword();
    await waitFor(() =>
      expect(navigate).toHaveBeenCalledWith({ to: "/login" }),
    );
    expect(recoverCheck).toHaveBeenLastCalledWith({
      session_id: "s1",
      otp: "123456",
    });
    expect(resetPassword).toHaveBeenCalledExactlyOnceWith({
      session_id: "s1",
      ...passwords,
    });
  });

  test("too many requests show how long to wait", async () => {
    expect.hasAssertions();
    recover.mockRejectedValue(new FsRequestError("Too many attempts", 429, 2));
    show(<ForgotPasswordPage />);
    await screen.findByLabelText("Email");
    vi.useFakeTimers();
    fill("Email", "jane@example.com");
    await act(async () => {
      click("Send");
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(screen.getByText("Too many attempts")).toBeDefined();
    expect(
      screen.getByRole<HTMLButtonElement>("button", {
        name: "Try again in 2 s",
      }).disabled,
    ).toBe(true);
  });

  test("a server without mails sends the user to an administrator", async () => {
    expect.hasAssertions();
    recovery = "";
    show(<ForgotPasswordPage />);
    await screen.findByText(/Ask an administrator/);
    expect(screen.queryByLabelText("Email")).toBeNull();
  });
});

describe("reset password", () => {
  test("the link sets the password and leads to the login", async () => {
    expect.hasAssertions();
    authUser = { id: 1 };
    show(<ResetPassword token="t1" />);
    await setPassword();
    await waitFor(() =>
      expect(navigate).toHaveBeenCalledWith({ to: "/login" }),
    );
    expect(recoverCheck).toHaveBeenCalledExactlyOnceWith("t1");
    expect(resetPassword).toHaveBeenCalledExactlyOnceWith({
      token: "t1",
      ...passwords,
    });
    expect(logout).toHaveBeenCalledTimes(1);
  });

  test("different passwords are not sent", async () => {
    expect.hasAssertions();
    show(<ResetPassword token="t1" />);
    await screen.findByLabelText("New password");
    fill("New password", "new-secret");
    fill("Confirm new password", "other-secret");
    click("Change password");
    await screen.findByText("Passwords do not match");
    expect(resetPassword).not.toHaveBeenCalled();
  });

  test.each([undefined, "old"])(
    "the token %s asks for a new link",
    async (token) => {
      expect.hasAssertions();
      recoverCheck.mockRejectedValue(new FsRequestError("Invalid token", 422));
      show(<ResetPassword token={token} />);
      const link = await screen.findByText<HTMLAnchorElement>("Get a new link");
      expect(link.getAttribute("href")).toBe("/forgot-password");
      expect(screen.queryByLabelText("New password")).toBeNull();
    },
  );

  test("a server that does not answer keeps the form", async () => {
    expect.hasAssertions();
    recoverCheck.mockRejectedValue(new FsRequestError("Bad gateway", 502));
    show(<ResetPassword token="t1" />);
    await expect(screen.findByLabelText("New password")).resolves.toBeDefined();
  });
});

describe("activate an account", () => {
  test("only the button activates the account", async () => {
    expect.hasAssertions();
    show(<Activate token="t1" />);
    expect(activate).not.toHaveBeenCalled();
    click("Activate");
    await screen.findByText("Your account is active");
    expect(activate).toHaveBeenCalledExactlyOnceWith("t1");
    expect(screen.getByText("Log in").getAttribute("href")).toBe("/login");
  });

  test("an old link can be replaced", async () => {
    expect.hasAssertions();
    activate.mockRejectedValue(new FsRequestError("Token expired", 400));
    show(<Activate token="t1" />);
    click("Activate");
    await screen.findByText("This link is too old");
    click("Send a new link");
    await screen.findByText("Check your inbox");
    expect(resendActivationLink).toHaveBeenCalledExactlyOnceWith("t1");
  });

  test.each([
    ["Invalid token", 400, "This link does not work"],
    ["Your account is already activated", 400, "Your account is active"],
    ["Too many attempts", 429, "Too many attempts"],
  ])("the error %s", async (message, status, text) => {
    expect.hasAssertions();
    activate.mockRejectedValue(new FsRequestError(message, status));
    show(<Activate token="t1" />);
    click("Activate");
    await expect(screen.findByText(text)).resolves.toBeDefined();
  });

  test("a link without a token does not work", () => {
    show(<Activate />);
    expect(screen.getByText("This link does not work")).toBeDefined();
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("confirm a new email address", () => {
  test("the button changes the address, also in the menu", async () => {
    expect.hasAssertions();
    authUser = { email: "old@example.com" };
    const user = { email: "new@example.com" };
    me.mockResolvedValue(user);
    show(<ConfirmEmail token="t1" />);
    expect(confirmEmail).not.toHaveBeenCalled();
    click("Confirm");
    await screen.findByText("Your email address has changed");
    expect(confirmEmail).toHaveBeenCalledExactlyOnceWith("t1");
    expect(setAuthUser).toHaveBeenCalledExactlyOnceWith(user);
  });

  test("works without a session, and if the user cannot be loaded", async () => {
    expect.hasAssertions();
    show(<ConfirmEmail token="t1" />);
    click("Confirm");
    await screen.findByText("Your email address has changed");
    expect(me).not.toHaveBeenCalled();
    cleanup();

    authUser = {};
    me.mockRejectedValue(new Error("offline"));
    show(<ConfirmEmail token="t1" />);
    click("Confirm");
    await screen.findByText("Your email address has changed");
    expect(me).toHaveBeenCalledTimes(1);
  });

  test.each([
    ["Invalid token", "This link does not work"],
    ["Token expired", "This link is too old"],
    [
      "This email address is not available",
      "This email address is not available",
    ],
  ])("the error %s", async (message, text) => {
    expect.hasAssertions();
    confirmEmail.mockRejectedValue(new FsRequestError(message, 400));
    show(<ConfirmEmail token="t1" />);
    click("Confirm");
    await expect(screen.findByText(text)).resolves.toBeDefined();
  });
});
