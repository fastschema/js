import { expect, test } from "vitest";

import { firstContentUrl } from "./first-content-url";

import type { SchemaDefinition } from "fastschema";

const schemas = (...names: string[]) =>
  names.map((name) => ({ name }) as SchemaDefinition);

test("opens the first schema of the Content menu", () => {
  expect(firstContentUrl(schemas("tag", "post"))).toBe("/content/post");
});

test("opens the first schema of a leading group", () => {
  expect(firstContentUrl(schemas("tag", "order_item", "order"))).toBe(
    "/content/order",
  );
});

test("has no page when only system schemas exist", () => {
  expect(firstContentUrl(schemas("user", "role", "file"))).toBeUndefined();
});
