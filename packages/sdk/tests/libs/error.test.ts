import { afterEach, describe, expect, it, vi } from "vitest";

import { FsRequest } from "src/request";
import { FsRequestError } from "src/request/base";

describe("Error tests", async () => {
  it("should create a new FsRequestError instance", () => {
    const error = new FsRequestError("Failed to fetch");
    expect(error).toBeInstanceOf(FsRequestError);
    expect(error.message).toBe("Failed to fetch");
    expect(error.isNetworkError).toBe(true);
  });

  it("should create a new FsRequestError instance without network error", () => {
    const error = new FsRequestError("An error occurred");
    expect(error).toBeInstanceOf(FsRequestError);
    expect(error.message).toBe("An error occurred");
    expect(error.isNetworkError).toBe(false);
  });

  describe("retryAfter", () => {
    afterEach(() => vi.unstubAllGlobals());

    it.each([
      ["42", 42],
      ["Wed, 21 Oct 2026 07:28:00 GMT", undefined],
      [undefined, undefined],
    ])("reads the header %s as %s", async (header, retryAfter) => {
      const headers = header ? { "Retry-After": header } : undefined;
      vi.stubGlobal(
        "fetch",
        vi.fn(async () => new Response("{}", { status: 429, headers })),
      );
      const request = new FsRequest("https://example.local", {
        getAuthToken: async () => "",
      });
      await expect(request.get("/todo")).rejects.toMatchObject({
        status: 429,
        retryAfter,
      });
    });
  });
});
