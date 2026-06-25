/**
 * @vitest-environment node
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { FastSchema } from "src";
import { logger } from "src/logger";

import type { AuthStore } from "src";

// Auth store with no stored tokens — mirrors a fresh, not-signed-in visitor.
const emptyAuthStore = (): AuthStore => ({
  getDefaultKey: () => "default",
  setToken: async () => {},
  getToken: async () => undefined,
  clearToken: async () => {},
  setRefreshToken: async () => {},
  getRefreshToken: async () => undefined,
  clearRefreshToken: async () => {},
});

const response = (body: unknown, status: number) =>
  new Response(typeof body === "string" ? body : JSON.stringify(body), {
    status,
  });

describe("FastSchema.init", () => {
  const originalFetch = globalThis.fetch;
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(logger, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("does not log an error when the visitor is not signed in (401)", async () => {
    globalThis.fetch = vi.fn(async () =>
      response("Unauthorized", 401),
    ) as typeof fetch;

    const fs = new FastSchema("http://api.local", {
      authStore: emptyAuthStore(),
    });
    await fs.init();

    expect(errorSpy).not.toHaveBeenCalled();
    expect(fs.state().initialized).toBe(true);
    expect(fs.state().authUser).toBeUndefined();
  });

  it("logs an error for genuine failures (500)", async () => {
    globalThis.fetch = vi.fn(async () =>
      response("Internal Server Error", 500),
    ) as typeof fetch;

    const fs = new FastSchema("http://api.local", {
      authStore: emptyAuthStore(),
    });
    await fs.init();

    expect(errorSpy).toHaveBeenCalledTimes(1);
    expect(fs.state().initialized).toBe(true);
  });
});
