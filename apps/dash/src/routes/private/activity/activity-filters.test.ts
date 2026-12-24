import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";

import { buildActivityQuery, toTimeRange } from "./activity-filters";

describe("toTimeRange", () => {
  beforeAll(() => {
    vi.stubEnv("TZ", "Asia/Ho_Chi_Minh");
  });
  afterAll(() => {
    vi.unstubAllEnvs();
  });

  test("covers a whole day in local time", () => {
    expect(new Date(2026, 0, 1).getTimezoneOffset()).toBe(-420);
    expect(toTimeRange({ from: "2026-07-01", to: "2026-07-01" })).toEqual({
      from: "2026-06-30T17:00:00.000Z",
      to: "2026-07-01T16:59:59.999Z",
    });
  });

  test("crosses the end of a year", () => {
    expect(toTimeRange({ to: "2026-12-31" }).to).toBe(
      "2026-12-31T16:59:59.999Z",
    );
  });

  test("leaves out what is not a day", () => {
    expect(toTimeRange({ from: "yesterday" })).toEqual({});
  });
});

test("sends only the filters that are set", () => {
  expect(buildActivityQuery({ schema: "post", action: "" }, 2, 20)).toBe(
    "page=2&limit=20&schema=post",
  );
});
