/**
 * @vitest-environment node
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { FastSchema } from "src";
import { DEFAULT_BRAND } from "src/constants/brand";
import { logger } from "src/logger";

import type { AuthStore } from "src";

// Fresh, not-signed-in visitor (guest).
const emptyAuthStore = (): AuthStore => ({
  getDefaultKey: () => "default",
  setToken: async () => {},
  getToken: async () => undefined,
  clearToken: async () => {},
  setRefreshToken: async () => {},
  getRefreshToken: async () => undefined,
  clearRefreshToken: async () => {},
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });

// Routes fetch by URL so /auth/me and /config/brand can return independently.
const routeFetch = (
  handlers: Record<"me" | "brand", () => Response>,
): typeof fetch =>
  vi.fn(async (input: RequestInfo | URL) => {
    const url = typeof input === "string" ? input : (input as Request).url;
    if (url.includes("/config/brand")) return handlers.brand();
    return handlers.me();
  }) as typeof fetch;

describe("FastSchema brand", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.spyOn(logger, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("merges the brand response over the default (guest gets brand)", async () => {
    globalThis.fetch = routeFetch({
      me: () => json("Unauthorized", 401),
      brand: () =>
        json({ data: { name: "Acme", description: "", logo: "https://x/l.png" } }),
    });

    const fs = new FastSchema("http://api.local", {
      authStore: emptyAuthStore(),
    });
    await fs.init();

    // name/logo taken from response; empty description falls back to default.
    expect(fs.brand()).toEqual({
      name: "Acme",
      description: DEFAULT_BRAND.description,
      logo: "https://x/l.png",
      favicon: "",
    });
    expect(fs.state().authUser).toBeUndefined();
  });

  it("falls back to DEFAULT_BRAND when the endpoint fails", async () => {
    globalThis.fetch = routeFetch({
      me: () => json("Unauthorized", 401),
      brand: () => json("Server Error", 500),
    });

    const fs = new FastSchema("http://api.local", {
      authStore: emptyAuthStore(),
    });
    await fs.init();

    expect(fs.brand()).toEqual(DEFAULT_BRAND);
  });

  it("returns DEFAULT_BRAND before init runs", () => {
    const fs = new FastSchema("http://api.local", {
      authStore: emptyAuthStore(),
    });
    expect(fs.brand()).toEqual(DEFAULT_BRAND);
  });
});
