import { describe, expect, test } from "vitest";

import type { FieldDefinition, SchemaDefinition } from "fastschema";

import {
  createFieldZodSchema,
  createSchemaDefaultValues,
  createSchemaZodObject,
  getFieldDefaultValue,
} from "./validation";

const field = (overrides: Partial<FieldDefinition>): FieldDefinition =>
  ({
    type: "string",
    name: "title",
    label: "Title",
    optional: false,
    ...overrides,
  }) as FieldDefinition;

describe("createFieldZodSchema", () => {
  test("requires a non-empty string for a mandatory string field", () => {
    const schema = createFieldZodSchema(field({ type: "string" }));
    expect(schema.safeParse("hello").success).toBe(true);
    expect(schema.safeParse("").success).toBe(false);
  });

  test("enforces the size constraint as a max length", () => {
    const schema = createFieldZodSchema(field({ type: "string", size: 3 }));
    expect(schema.safeParse("abc").success).toBe(true);
    expect(schema.safeParse("abcd").success).toBe(false);
  });

  test("coerces and bounds integer fields by their byte type", () => {
    const schema = createFieldZodSchema(field({ type: "int8", name: "n" }));
    expect(schema.safeParse(127).success).toBe(true);
    expect(schema.safeParse(128).success).toBe(false);
  });

  test("rejects negatives for unsigned integer fields", () => {
    const schema = createFieldZodSchema(field({ type: "uint8", name: "n" }));
    expect(schema.safeParse(0).success).toBe(true);
    expect(schema.safeParse(-1).success).toBe(false);
  });

  test("validates booleans", () => {
    const schema = createFieldZodSchema(field({ type: "bool", name: "active" }));
    expect(schema.safeParse(true).success).toBe(true);
    expect(schema.safeParse("nope").success).toBe(false);
  });

  test("constrains enum fields to their declared values", () => {
    const schema = createFieldZodSchema(
      field({
        type: "enum",
        name: "status",
        enums: [{ value: "draft" }, { value: "published" }],
      }),
    );
    expect(schema.safeParse("draft").success).toBe(true);
    expect(schema.safeParse("archived").success).toBe(false);
  });

  test("allows null/undefined for optional fields", () => {
    const schema = createFieldZodSchema(
      field({ type: "string", optional: true }),
    );
    expect(schema.safeParse(null).success).toBe(true);
    expect(schema.safeParse(undefined).success).toBe(true);
  });
});

describe("createSchemaZodObject", () => {
  test("includes non-system fields and skips system fields", () => {
    const schemaDef = {
      name: "post",
      fields: [
        field({ type: "string", name: "title" }),
        field({ type: "string", name: "id", is_system_field: true }),
      ],
    } as unknown as SchemaDefinition;

    const obj = createSchemaZodObject(schemaDef);
    expect(Object.keys(obj.shape)).toEqual(["title"]);
  });
});

describe("getFieldDefaultValue", () => {
  test("returns an existing value when provided", () => {
    expect(getFieldDefaultValue(field({ type: "string" }), "kept")).toBe("kept");
  });

  test("parses the field default for numeric types", () => {
    expect(
      getFieldDefaultValue(field({ type: "int", name: "n", default: "42" })),
    ).toBe(42);
  });

  test("parses boolean defaults", () => {
    expect(
      getFieldDefaultValue(
        field({ type: "bool", name: "active", default: "true" }),
      ),
    ).toBe(true);
  });

  test("returns false as the type default for booleans without a default", () => {
    expect(getFieldDefaultValue(field({ type: "bool", name: "active" }))).toBe(
      false,
    );
  });

  test("returns an empty string as the fallback default", () => {
    expect(getFieldDefaultValue(field({ type: "string", name: "title" }))).toBe(
      "",
    );
  });
});

describe("createSchemaDefaultValues", () => {
  test("builds defaults for non-system fields, preferring existing content", () => {
    const schemaDef = {
      name: "post",
      fields: [
        field({ type: "string", name: "title" }),
        field({ type: "bool", name: "active" }),
        field({ type: "string", name: "id", is_system_field: true }),
      ],
    } as unknown as SchemaDefinition;

    const defaults = createSchemaDefaultValues(schemaDef, { title: "Hello" });
    expect(defaults).toEqual({ title: "Hello", active: false });
  });
});
