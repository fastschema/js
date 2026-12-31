import { expect, test } from "vitest";

import {
  defaultExpiryDays,
  endOfDay,
  expiryPresets,
  inDays,
  toDateInput,
} from "./api-key-expiry";

test("offers no more days than the server allows", () => {
  expect(expiryPresets(365)).toStrictEqual([30, 90, 365]);
  expect(expiryPresets(730)).toStrictEqual([30, 90, 365, 730]);
  expect(expiryPresets(60)).toStrictEqual([30, 60]);
  expect(expiryPresets(7)).toStrictEqual([7]);
  expect([365, 90, 7].map(defaultExpiryDays)).toStrictEqual([90, 90, 7]);
});

test("a chosen day counts completely, in local time", () => {
  const end = endOfDay("2027-03-09");
  expect(end).toStrictEqual(new Date(2027, 2, 9, 23, 59, 59));
  expect(end && toDateInput(end)).toBe("2027-03-09");
  expect(endOfDay("")).toBeUndefined();
});

test("counts days from now", () => {
  const now = new Date("2027-01-01T10:00:00Z");
  expect(inDays(30, now).toISOString()).toBe("2027-01-31T10:00:00.000Z");
});
