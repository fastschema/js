import { describe, expect, test } from "vitest";

import { undoOf } from "./relation-undo";

import type { FieldRelation } from "fastschema";

const relation = (type: FieldRelation["type"], owner?: boolean) => ({
  schema: "tag",
  field: "posts",
  type,
  owner,
});
const items = [{ id: "new" }];
const before = [{ id: "old" }];

describe("undoOf", () => {
  test("a detach is taken back by attaching the same records", () => {
    for (const type of ["m2m", "o2m", "o2o"] as const) {
      expect(undoOf("detach", items, relation(type), before)).toEqual({
        operation: "$add",
        items,
      });
    }
  });

  test("an attach to a list of records is taken back by detaching them", () => {
    expect(undoOf("attach", items, relation("m2m"), before)).toEqual({
      operation: "$clear",
      items,
    });
  });

  test("an attach that replaced a record brings that record back", () => {
    expect(undoOf("attach", items, relation("o2m"), before)).toEqual({
      operation: "$add",
      items: before,
    });
    expect(undoOf("attach", items, relation("o2m", false), [])).toEqual({
      operation: "$clear",
      items,
    });
  });

  test("offers nothing when the former partner is not known", () => {
    expect(undoOf("attach", items, relation("o2m", true), [])).toBeUndefined();
    expect(undoOf("attach", items, relation("o2o", true), [])).toBeUndefined();
    expect(undoOf("attach", items, relation("o2o"), before)).toBeUndefined();
  });
});
