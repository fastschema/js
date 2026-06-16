import { describe, expect, it } from "vitest";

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
});
