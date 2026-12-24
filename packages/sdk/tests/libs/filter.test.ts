import { describe, expect, it } from "vitest";

import {
  buildContentListFilter,
  buildFilterCondition,
  buildFilterGroup,
  createEmptyFilterState,
  createFilterCondition,
  createFilterGroup,
  generateId,
  isFilterStateValid,
  parseFilterToState,
  validateFilterState,
} from "src";

import type { FieldOption, FieldType, FilterGroup } from "src";

const field = (
  value: string,
  type: FieldType,
  label = value,
): FieldOption => ({
  value,
  label,
  type,
  fieldDef: { name: value, type },
  isRelationField: false,
  depth: 0,
});

const fields: FieldOption[] = [
  field("name", "string", "Name"),
  field("age", "int", "Age"),
  field("created_at", "time", "Created"),
];

describe("Filter builder", () => {
  it("builds a shorthand condition for $eq primitives", () => {
    expect(buildFilterCondition(createFilterCondition("name", "$eq", "alice"))).toEqual(
      { name: "alice" },
    );
  });

  it("builds an operator object for non-$eq operators", () => {
    expect(buildFilterCondition(createFilterCondition("age", "$gte", 18))).toEqual({
      age: { $gte: 18 },
    });
  });

  it("expands $between into $gte/$lte", () => {
    expect(
      buildFilterCondition(createFilterCondition("age", "$between", [10, 20])),
    ).toEqual({ age: { $gte: 10, $lte: 20 } });
  });

  it("encodes $null as a boolean", () => {
    expect(buildFilterCondition(createFilterCondition("name", "$null", "true"))).toEqual(
      { name: { $null: true } },
    );
  });

  it("returns null when a required value is missing", () => {
    expect(buildFilterCondition(createFilterCondition("name", "$gt", ""))).toBeNull();
  });

  it("returns null when the field path is empty", () => {
    expect(buildFilterCondition(createFilterCondition("", "$eq", "x"))).toBeNull();
  });

  it("formats Date values to ISO strings", () => {
    const date = new Date("2024-01-02T03:04:05.000Z");
    expect(
      buildFilterCondition(createFilterCondition("created_at", "$gte", date)),
    ).toEqual({ created_at: { $gte: "2024-01-02T03:04:05.000Z" } });
  });

  it("flattens an AND group of simple field conditions into one object", () => {
    const group: FilterGroup = createFilterGroup("$and", [
      createFilterCondition("name", "$eq", "alice"),
      createFilterCondition("age", "$gte", 18),
    ]);
    expect(buildFilterGroup(group)).toEqual({
      name: "alice",
      age: { $gte: 18 },
    });
  });

  it("wraps an OR group under its logical operator", () => {
    const group: FilterGroup = createFilterGroup("$or", [
      createFilterCondition("name", "$eq", "alice"),
      createFilterCondition("name", "$eq", "bob"),
    ]);
    expect(buildFilterGroup(group)).toEqual({
      $or: [{ name: "alice" }, { name: "bob" }],
    });
  });
});

describe("Filter parse/validate round-trip", () => {
  it("creates a fresh state seeded with a single blank condition", () => {
    const state = createEmptyFilterState();
    expect(state.root.logicalOperator).toBe("$and");
    expect(state.root.conditions).toHaveLength(1);
    // The seeded condition has no field/value yet, so it is not valid.
    expect(isFilterStateValid(state, fields)).toBe(false);
    // ...and it builds to no filter at all.
    expect(buildContentListFilter(state)).toBeUndefined();
  });

  it("parses a built filter back into a populated state", () => {
    const built = buildContentListFilter({
      root: createFilterGroup("$and", [
        createFilterCondition("name", "$eq", "alice"),
      ]),
    });
    expect(built).toBeDefined();

    const state = parseFilterToState(built, fields);
    expect(isFilterStateValid(state, fields)).toBe(true);
    expect(state.root.conditions.length).toBeGreaterThan(0);
  });

  it("keeps every operator of a field", () => {
    for (const filter of [
      { age: { $gt: 10, $lt: 500 } },
      { age: { $gte: 10, $lte: 500, $neq: 20 } },
    ]) {
      const built = buildContentListFilter(parseFilterToState(filter, fields));
      const [conditions] = [built?.$and as Record<string, object>[]];
      expect(Object.assign({}, ...conditions.map((c) => c.age))).toEqual(
        filter.age,
      );
    }
  });

  it("keeps two operators of a field inside an OR group together", () => {
    const filter = { $or: [{ age: { $gt: 1, $lt: 5 } }, { name: "a" }] };
    expect(
      buildContentListFilter(parseFilterToState(filter, fields)),
    ).toEqual({
      $or: [{ $and: [{ age: { $gt: 1 } }, { age: { $lt: 5 } }] }, { name: "a" }],
    });
  });

  it("asks for a value, also for a field that is not in the list", () => {
    const messages = (path: string, value?: unknown) =>
      validateFilterState(
        {
          root: createFilterGroup("$and", [
            createFilterCondition(path, "$gt", value),
          ]),
        },
        fields,
      ).map((error) => error.message);
    expect(messages("age")).toEqual(["Please enter a value"]);
    expect(messages("category.views")).toEqual(["Please enter a value"]);
    expect(messages("category.views", 1)).toEqual([]);
  });

  it("flags an incomplete condition during validation", () => {
    const state = {
      root: createFilterGroup("$and", [createFilterCondition("", "$eq", "")]),
    };
    const errors = validateFilterState(state, fields);
    expect(errors.length).toBeGreaterThan(0);
    expect(isFilterStateValid(state, fields)).toBe(false);
  });
});

describe("generateId", () => {
  it("produces non-empty unique ids", () => {
    const ids = new Set(Array.from({ length: 200 }, () => generateId()));
    expect(ids.size).toBe(200);
    for (const id of ids) {
      expect(id.length).toBeGreaterThan(0);
    }
  });
});
