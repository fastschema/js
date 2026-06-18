import { describe, expect, it } from "vitest";

import { insertBefore, mapEntries, slugToTitle, titleCase } from "./utils";

describe("titleCase", () => {
  it("capitalizes the first letter of each space-separated word", () => {
    expect(titleCase("hello world")).toBe("Hello World");
  });

  it("lowercases the remainder of each word", () => {
    expect(titleCase("hELLO WORLD")).toBe("Hello World");
  });

  it("returns an empty string unchanged", () => {
    expect(titleCase("")).toBe("");
  });
});

describe("slugToTitle", () => {
  it("converts hyphen separators to a title", () => {
    expect(slugToTitle("user-profile")).toBe("User Profile");
  });

  it("converts underscore separators to a title", () => {
    expect(slugToTitle("created_at")).toBe("Created At");
  });

  it("handles a single word", () => {
    expect(slugToTitle("posts")).toBe("Posts");
  });
});

describe("insertBefore", () => {
  it("inserts an item before the first matching target", () => {
    const result = insertBefore([1, 2, 3], 99, (n) => n === 2);
    expect(result).toEqual([1, 99, 2, 3]);
  });

  it("appends when no target matches", () => {
    const result = insertBefore([1, 2, 3], 99, (n) => n === 42);
    expect(result).toEqual([1, 2, 3, 99]);
  });

  it("does not mutate the input array", () => {
    const input = [1, 2, 3];
    insertBefore(input, 99, (n) => n === 2);
    expect(input).toEqual([1, 2, 3]);
  });

  it("inserts at the front when the target is the first element", () => {
    expect(insertBefore([1, 2], 0, (n) => n === 1)).toEqual([0, 1, 2]);
  });
});

describe("mapEntries", () => {
  it("transforms each entry while preserving keys order", () => {
    const result = mapEntries({ a: 1, b: 2 }, (k, v) => [k.toUpperCase(), v * 10]);
    expect(result).toEqual({ A: 10, B: 20 });
  });

  it("allows remapping keys", () => {
    const result = mapEntries({ x: 1 }, (k, v) => [`${k}_key`, v]);
    expect(result).toEqual({ x_key: 1 });
  });

  it("returns an empty object for an empty input", () => {
    expect(mapEntries({}, (k, v) => [k, v])).toEqual({});
  });
});
