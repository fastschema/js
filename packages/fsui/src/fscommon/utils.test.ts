import { describe, expect, test } from "vitest";

import {
  insertBefore,
  mapEntries,
  shortenIfUuid,
  slugToTitle,
  titleCase,
} from "./utils";

describe("titleCase", () => {
  test("capitalizes the first letter of each space-separated word", () => {
    expect(titleCase("hello world")).toBe("Hello World");
  });

  test("lowercases the remainder of each word", () => {
    expect(titleCase("hELLO WORLD")).toBe("Hello World");
  });

  test("returns an empty string unchanged", () => {
    expect(titleCase("")).toBe("");
  });
});

describe("slugToTitle", () => {
  test("converts hyphen separators to a title", () => {
    expect(slugToTitle("user-profile")).toBe("User Profile");
  });

  test("converts underscore separators to a title", () => {
    expect(slugToTitle("created_at")).toBe("Created At");
  });

  test("handles a single word", () => {
    expect(slugToTitle("posts")).toBe("Posts");
  });
});

describe("insertBefore", () => {
  test("inserts an item before the first matching target", () => {
    const result = insertBefore([1, 2, 3], 99, (n) => n === 2);
    expect(result).toEqual([1, 99, 2, 3]);
  });

  test("appends when no target matches", () => {
    const result = insertBefore([1, 2, 3], 99, (n) => n === 42);
    expect(result).toEqual([1, 2, 3, 99]);
  });

  test("does not mutate the input array", () => {
    const input = [1, 2, 3];
    insertBefore(input, 99, (n) => n === 2);
    expect(input).toEqual([1, 2, 3]);
  });

  test("inserts at the front when the target is the first element", () => {
    expect(insertBefore([1, 2], 0, (n) => n === 1)).toEqual([0, 1, 2]);
  });
});

describe("mapEntries", () => {
  test("transforms each entry while preserving keys order", () => {
    const result = mapEntries({ a: 1, b: 2 }, (k, v) => [k.toUpperCase(), v * 10]);
    expect(result).toEqual({ A: 10, B: 20 });
  });

  test("allows remapping keys", () => {
    const result = mapEntries({ x: 1 }, (k, v) => [`${k}_key`, v]);
    expect(result).toEqual({ x_key: 1 });
  });

  test("returns an empty object for an empty input", () => {
    expect(mapEntries({}, (k, v) => [k, v])).toEqual({});
  });
});

test("shortenIfUuid shortens an id, and leaves a label as it is", () => {
  expect(shortenIfUuid("0193f0a2-7b1c-7def-8123-456789abcdef")).toBe(
    "0193f..bcdef",
  );
  expect(shortenIfUuid("A label that is longer")).toBe("A label that is longer");
});
