import { describe, expect, test } from "vitest";

import { changedValues } from "./changed-values";

describe("changedValues", () => {
  test("keeps the primary key and what differs from the loaded record", () => {
    expect(
      changedValues(
        { id: "a", title: "Two", views: 0, meta: { a: [1] }, note: null },
        { id: "a", title: "One", views: 0, meta: { a: [1] }, note: "x" },
        "id",
      ),
    ).toEqual({ id: "a", title: "Two", note: null });
  });

  test("tells 0, false, an empty string and null apart", () => {
    expect(
      changedValues(
        { code: "a", a: 0, b: false, c: "", d: null },
        { code: "a", a: null, b: null, c: null, d: "" },
        "code",
      ),
    ).toEqual({ code: "a", a: 0, b: false, c: "", d: null });
  });
});
