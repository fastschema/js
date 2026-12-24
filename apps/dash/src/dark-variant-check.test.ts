import { expect, test } from "vitest";

import { hasDarkVariants } from "../scripts/dark-variant-check";

test("finds the dark rules in built CSS", () => {
  expect(hasDarkVariants(".dark\\:bg-input:is(.dark *){color:red}")).toBe(true);
});

test("does not take the dark colour tokens for dark rules", () => {
  expect(hasDarkVariants(".dark{--background:#000}")).toBe(false);
});
