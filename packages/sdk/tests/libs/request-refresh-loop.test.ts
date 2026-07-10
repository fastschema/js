/**
 * @vitest-environment node
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import { FastSchema } from "src";

import type { AuthStore } from "src";

const REFRESH_PATH = "/auth/token/refresh";

// In-memory store so a test can start from "signed in with a refresh token"
// and then assert what is left after a failed refresh.
const memoryAuthStore = (
  token?: string,
  refreshToken?: string,
): AuthStore => {
  let access = token;
  let refresh = refreshToken;

  return {
    getDefaultKey: () => "default",
    setToken: async (value: string) => {
      access = value;
    },
    getToken: async () => access,
    clearToken: async () => {
      access = undefined;
    },
    setRefreshToken: async (value: string) => {
      refresh = value;
    },
    getRefreshToken: async () => refresh,
    clearRefreshToken: async () => {
      refresh = undefined;
    },
  };
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });

const unauthorized = () => new Response("Unauthorized", { status: 401 });

const b64url = (value: unknown) =>
  Buffer.from(JSON.stringify(value)).toString("base64url");

// A token whose header and payload both decode, so `parseUserInfo` on a
// successful refresh does not blow up. The signature is never verified client
// side, so any placeholder does.
const fakeJwt = () =>
  [
    b64url({ alg: "HS256", typ: "JWT" }),
    b64url({ user: { id: 1, username: "root" }, exp: 4102444800 }),
    "signature",
  ].join(".");

const urlOf = (input: unknown) =>
  typeof input === "string" ? input : String(input);

const countRefreshCalls = (mock: ReturnType<typeof vi.fn>) =>
  mock.mock.calls.filter((call) => urlOf(call[0]).includes(REFRESH_PATH)).length;

describe("401 refresh interceptor", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("does not recurse when the refresh endpoint itself answers 401", async () => {
    const fetchMock = vi.fn(async () => unauthorized());
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const fs = new FastSchema("http://api.local", {
      authStore: memoryAuthStore("stale", "stale-refresh"),
    });

    await expect(fs.request().get("/content/post/1")).rejects.toThrow();

    // Original request, refresh attempt, nothing else. No retry: refresh failed.
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(countRefreshCalls(fetchMock)).toBe(1);
  });

  it("collapses concurrent 401s into a single refresh call", async () => {
    const fetchMock = vi.fn(async (input: unknown) => {
      if (urlOf(input).includes(REFRESH_PATH)) {
        // Give the other in-flight requests a chance to reach the interceptor
        // before this refresh settles.
        await new Promise((resolve) => setTimeout(resolve, 10));
        return unauthorized();
      }
      return unauthorized();
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const fs = new FastSchema("http://api.local", {
      authStore: memoryAuthStore("stale", "stale-refresh"),
    });

    const results = await Promise.allSettled(
      Array.from({ length: 5 }, (_, i) =>
        fs.request().get(`/content/post/${i}`),
      ),
    );

    expect(results.every((r) => r.status === "rejected")).toBe(true);
    expect(countRefreshCalls(fetchMock)).toBe(1);
  });

  it("clears both tokens when the refresh is rejected with a 4xx", async () => {
    globalThis.fetch = vi.fn(async () => unauthorized()) as unknown as typeof fetch;

    const store = memoryAuthStore("stale", "stale-refresh");
    const fs = new FastSchema("http://api.local", { authStore: store });

    await expect(fs.request().get("/content/post/1")).rejects.toThrow();

    expect(await store.getToken()).toBeUndefined();
    expect(await store.getRefreshToken()).toBeUndefined();
  });

  it("keeps both tokens when the refresh fails with a 5xx", async () => {
    globalThis.fetch = vi.fn(async (input: unknown) =>
      urlOf(input).includes(REFRESH_PATH)
        ? new Response("boom", { status: 500 })
        : unauthorized(),
    ) as unknown as typeof fetch;

    const store = memoryAuthStore("stale", "stale-refresh");
    const fs = new FastSchema("http://api.local", { authStore: store });

    await expect(fs.request().get("/content/post/1")).rejects.toThrow();

    expect(await store.getToken()).toBe("stale");
    expect(await store.getRefreshToken()).toBe("stale-refresh");
  });

  it("keeps both tokens when the refresh fails with a network error", async () => {
    globalThis.fetch = vi.fn(async (input: unknown) => {
      if (urlOf(input).includes(REFRESH_PATH)) {
        throw new TypeError("Failed to fetch");
      }
      return unauthorized();
    }) as unknown as typeof fetch;

    const store = memoryAuthStore("stale", "stale-refresh");
    const fs = new FastSchema("http://api.local", { authStore: store });

    await expect(fs.request().get("/content/post/1")).rejects.toThrow();

    expect(await store.getToken()).toBe("stale");
    expect(await store.getRefreshToken()).toBe("stale-refresh");
  });

  it("retries the original request exactly once after a successful refresh", async () => {
    const token = fakeJwt();
    let contentCalls = 0;

    const fetchMock = vi.fn(async (input: unknown) => {
      if (urlOf(input).includes(REFRESH_PATH)) {
        return json({ data: { token, refresh_token: "fresh-refresh" } });
      }
      contentCalls += 1;
      return contentCalls === 1 ? unauthorized() : json({ data: { id: 1 } });
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const store = memoryAuthStore("stale", "stale-refresh");
    const fs = new FastSchema("http://api.local", { authStore: store });

    await expect(fs.request().get("/content/post/1")).resolves.toEqual({ id: 1 });

    expect(contentCalls).toBe(2);
    expect(countRefreshCalls(fetchMock)).toBe(1);
    expect(await store.getToken()).toBe(token);
    expect(await store.getRefreshToken()).toBe("fresh-refresh");
  });

  it("allows a second refresh after the first one completed", async () => {
    const token = fakeJwt();
    let contentCalls = 0;

    const fetchMock = vi.fn(async (input: unknown) => {
      if (urlOf(input).includes(REFRESH_PATH)) {
        return json({ data: { token, refresh_token: "fresh-refresh" } });
      }
      contentCalls += 1;
      // Every odd content call answers 401, forcing a fresh refresh each round.
      return contentCalls % 2 === 1 ? unauthorized() : json({ data: { id: 1 } });
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const fs = new FastSchema("http://api.local", {
      authStore: memoryAuthStore("stale", "stale-refresh"),
    });

    await expect(fs.request().get("/content/post/1")).resolves.toEqual({ id: 1 });
    await expect(fs.request().get("/content/post/2")).resolves.toEqual({ id: 1 });

    // The single-flight guard must release after each refresh settles.
    expect(countRefreshCalls(fetchMock)).toBe(2);
  });

  it("reports an expired session only when a refresh token was present", async () => {
    globalThis.fetch = vi.fn(async () => unauthorized()) as unknown as typeof fetch;

    const onAuthExpired = vi.fn();
    const guest = new FastSchema("http://api.local", {
      authStore: memoryAuthStore(),
      onAuthExpired,
    });
    await expect(guest.request().get("/content/post/1")).rejects.toThrow();
    expect(onAuthExpired).not.toHaveBeenCalled();

    const signedIn = new FastSchema("http://api.local", {
      authStore: memoryAuthStore("stale", "stale-refresh"),
      onAuthExpired,
    });
    await expect(signedIn.request().get("/content/post/1")).rejects.toThrow();
    expect(onAuthExpired).toHaveBeenCalledTimes(1);
  });
});
