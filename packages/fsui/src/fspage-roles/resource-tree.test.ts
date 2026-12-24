import { describe, expect, test } from "vitest";

import { filterResources, groupPermission } from "./resource-tree";

import type { Resource } from "fastschema";

const leaf = (id: string): Resource => ({ id, name: id });
const group = (id: string, ...resources: Resource[]): Resource => ({
  id,
  name: id,
  group: true,
  resources,
});
const tree = [
  group(
    "api",
    leaf("api.config"),
    group(
      "api.content",
      group("api.content.post", leaf("api.content.post.list")),
      group("api.content.tag", leaf("api.content.tag.list")),
    ),
  ),
];
const ids = (resources: Resource[]): string[] =>
  resources.flatMap((r) => (r.resources ? ids(r.resources) : [r.id]));

describe("filterResources", () => {
  test("keeps the groups of the matches", () => {
    expect(ids(filterResources(tree, new Set(), "Post"))).toEqual([
      "api.content.post.list",
    ]);
  });

  test("leaves out what is assigned, alone or with its group", () => {
    const assigned = new Set(["api.config", "api.content.tag.*"]);
    expect(ids(filterResources(tree, assigned, ""))).toEqual([
      "api.content.post.list",
    ]);
  });

  test("returns nothing without a match", () => {
    expect(filterResources(tree, new Set(), "nothing")).toEqual([]);
  });
});

test("a group permission ends with a wildcard", () => {
  expect(groupPermission(tree[0])).toBe("api.*");
});
