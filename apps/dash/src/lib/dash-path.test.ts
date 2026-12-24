import { describe, expect, test } from "vitest";

import { loginUrl, safeRedirect } from "./dash-path";

describe("loginUrl", () => {
  test("returns to the page with its search", () => {
    expect(
      loginUrl({ pathname: "/dash/users/edit", search: "?id=a&x=1", hash: "" }),
    ).toBe(
      `/dash/login?redirect=${encodeURIComponent("/users/edit?id=a&x=1")}`,
    );
  });

  test("needs no redirect for the home page", () => {
    expect(loginUrl({ pathname: "/dash/", search: "", hash: "" })).toBe(
      "/dash/login",
    );
  });
});

describe("safeRedirect", () => {
  test("keeps a path of the dashboard", () => {
    expect(safeRedirect("/users?page=2")).toBe("/users?page=2");
  });

  test.each([
    undefined,
    "",
    "https://example.com",
    "//example.com",
    "/\\example.com",
    "javascript:alert(1)",
  ])("opens the home page for %s", (redirect) => {
    expect(safeRedirect(redirect)).toBe("/");
  });
});
