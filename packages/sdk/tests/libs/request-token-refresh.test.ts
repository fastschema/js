/**
 * @vitest-environment node
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { FsRequest } from "src/request";

// Builds a fetch stub that returns the given queued Responses in order.
const queuedFetch = (responses: Response[]) => {
  let call = 0;
  return vi.fn(
    async (_url: RequestInfo | URL, _init?: RequestInit): Promise<Response> => {
      const res = responses[Math.min(call, responses.length - 1)];
      call += 1;
      return res;
    },
  );
};

const ok = (data: unknown) =>
  new Response(JSON.stringify({ data }), { status: 200 });
const unauthorized = () => new Response("Unauthorized", { status: 401 });

describe("Token refresh on 401", () => {
  const originalFetch = globalThis.fetch;
  let token = "stale";

  beforeEach(() => {
    token = "stale";
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("refreshes the token and retries once on a 401, then succeeds", async () => {
    const fetchMock = queuedFetch([unauthorized(), ok({ id: 1 })]);
    globalThis.fetch = fetchMock as typeof fetch;

    const refreshAuthToken = vi.fn(async () => {
      token = "fresh";
      return true;
    });

    const request = new FsRequest("http://api.local", {
      getAuthToken: () => Promise.resolve(token),
      refreshAuthToken,
    });

    const result = await request.get<{ id: number }>("/content/post/1");

    expect(result).toEqual({ id: 1 });
    expect(refreshAuthToken).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    // Retry must carry the refreshed bearer token.
    const retryInit = fetchMock.mock.calls[1]?.[1];
    const headers = retryInit?.headers as Record<string, string>;
    expect(headers["Authorization"]).toBe("Bearer fresh");
  });

  it("does not retry when no refresh callback is configured", async () => {
    const fetchMock = queuedFetch([unauthorized()]);
    globalThis.fetch = fetchMock as typeof fetch;

    const request = new FsRequest("http://api.local", {
      getAuthToken: () => Promise.resolve(token),
    });

    await expect(request.get("/content/post/1")).rejects.toThrow();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("does not retry again when the refresh fails", async () => {
    const fetchMock = queuedFetch([unauthorized(), unauthorized()]);
    globalThis.fetch = fetchMock as typeof fetch;

    const refreshAuthToken = vi.fn(async () => false);
    const request = new FsRequest("http://api.local", {
      getAuthToken: () => Promise.resolve(token),
      refreshAuthToken,
    });

    await expect(request.get("/content/post/1")).rejects.toThrow();
    expect(refreshAuthToken).toHaveBeenCalledTimes(1);
    // First attempt only: refresh returned false, so no retry fetch happens.
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
