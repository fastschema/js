import { expect, test } from "vitest";

import { formatRelationCount } from "./relation-count";

test.each([
  [undefined, "0"],
  [[1, 2], "2"],
  [[1, 2, 3], "3+"],
])("%j is shown as %s", (records, text) => {
  expect(formatRelationCount(records)).toBe(text);
});
