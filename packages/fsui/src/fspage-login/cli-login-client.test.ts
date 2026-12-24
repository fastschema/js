import { describe, expect, test } from "vitest";

import { buildSocialUrl } from "./cli-login-client";

describe("buildSocialUrl", () => {
  const base = "http://localhost:8000/api";

  test("uses web mode when no carrier is supplied", () => {
    expect(buildSocialUrl(base, "github")).toBe(
      "http://localhost:8000/api/auth/github/login?web=1",
    );
  });

  test("forwards the carrier as cli mode when supplied", () => {
    expect(buildSocialUrl(base, "google", "abc123")).toBe(
      "http://localhost:8000/api/auth/google/login?cli=abc123",
    );
  });

  test("url-encodes the carrier", () => {
    const carrier = "a b+c/d=";
    const url = buildSocialUrl(base, "github", carrier);
    expect(url).toBe(
      `http://localhost:8000/api/auth/github/login?cli=${encodeURIComponent(carrier)}`,
    );
    // The raw, unencoded carrier must not leak into the URL.
    expect(url).not.toContain("a b+c/d=");
  });
});
