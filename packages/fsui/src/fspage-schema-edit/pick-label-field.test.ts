import { describe, expect, test } from "vitest";

import { pickLabelField, isScalarPrimitive } from "./pick-label-field";

import type { FieldDefinition } from "fastschema";

const field = (name: string, type: string): FieldDefinition =>
  ({ name, type, label: name }) as FieldDefinition;

describe("pickLabelField", () => {
  test("prefers the first short-text (string) field", () => {
    expect(
      pickLabelField([
        field("count", "int"),
        field("title", "string"),
        field("body", "text"),
      ]),
    ).toBe("title");
  });

  test("upgrades from int to string target when both present", () => {
    expect(pickLabelField([field("age", "int"), field("name", "string")])).toBe(
      "name",
    );
  });

  test("falls back to first scalar primitive when no string field", () => {
    expect(
      pickLabelField([
        field("avatar", "file"),
        field("count", "int"),
        field("body", "text"),
      ]),
    ).toBe("count");
  });

  test("text counts as a scalar primitive fallback", () => {
    expect(pickLabelField([field("body", "text")])).toBe("body");
  });

  test("skips relation/json/file/bytes/bool for the scalar pick", () => {
    expect(
      pickLabelField([
        field("owner", "relation"),
        field("meta", "json"),
        field("avatar", "file"),
        field("raw", "bytes"),
        field("active", "bool"),
        field("price", "float64"),
      ]),
    ).toBe("price");
  });

  test("falls back to first non-relation field when no scalar primitive", () => {
    expect(
      pickLabelField([field("owner", "relation"), field("meta", "json")]),
    ).toBe("meta");
  });

  test("returns empty string when only relations exist", () => {
    expect(pickLabelField([field("owner", "relation")])).toBe("");
  });

  test("returns empty string for an empty field list", () => {
    expect(pickLabelField([])).toBe("");
  });
});

describe("isScalarPrimitive", () => {
  test("true for string/text/numeric/enum/time/uuid", () => {
    for (const t of ["string", "text", "int", "float64", "enum", "time", "uuid"]) {
      expect(isScalarPrimitive(field("f", t))).toBe(true);
    }
  });

  test("false for relation/json/file/bytes/bool", () => {
    for (const t of ["relation", "json", "file", "bytes", "bool"]) {
      expect(isScalarPrimitive(field("f", t))).toBe(false);
    }
  });
});
