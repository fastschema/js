import { z } from "zod";
import { describe, expect, it } from "vitest";

import {
  applyIntegerConstraints,
  createDefaultFormValues,
  createFieldZodSchema,
  createRootZodSchema,
  validateFormData,
} from "src";

import type { FieldDefinition, SchemaDefinition } from "src";

const stringField: FieldDefinition = {
  type: "string",
  name: "title",
  label: "Title",
};

const optionalIntField: FieldDefinition = {
  type: "int8",
  name: "score",
  label: "Score",
  optional: true,
};

describe("applyIntegerConstraints", () => {
  it("rejects non-integers", () => {
    const schema = applyIntegerConstraints("int", z.number());
    expect(schema.safeParse(1.5).success).toBe(false);
    expect(schema.safeParse(3).success).toBe(true);
  });

  it("enforces int8 min/max bounds", () => {
    const schema = applyIntegerConstraints("int8", z.number());
    expect(schema.safeParse(127).success).toBe(true);
    expect(schema.safeParse(128).success).toBe(false);
    expect(schema.safeParse(-128).success).toBe(true);
    expect(schema.safeParse(-129).success).toBe(false);
  });

  it("enforces a uint8 lower bound of zero", () => {
    const schema = applyIntegerConstraints("uint8", z.number());
    expect(schema.safeParse(-1).success).toBe(false);
    expect(schema.safeParse(255).success).toBe(true);
    expect(schema.safeParse(256).success).toBe(false);
  });
});

describe("createFieldZodSchema", () => {
  it("requires a non-empty string for required string fields", () => {
    const schema = createFieldZodSchema(stringField);
    expect(schema.safeParse("hello").success).toBe(true);
    expect(schema.safeParse("").success).toBe(false);
  });

  it("accepts null for optional fields", () => {
    const schema = createFieldZodSchema(optionalIntField);
    expect(schema.safeParse(null).success).toBe(true);
    expect(schema.safeParse(10).success).toBe(true);
    expect(schema.safeParse(200).success).toBe(false); // out of int8 range
  });

  it("wraps multiple non-file fields in an array", () => {
    const schema = createFieldZodSchema({
      type: "string",
      name: "tags",
      label: "Tags",
      multiple: true,
    });
    expect(schema.safeParse(["a", "b"]).success).toBe(true);
    expect(schema.safeParse("a").success).toBe(false);
  });
});

describe("createRootZodSchema + validateFormData", () => {
  const schemaDef: SchemaDefinition = {
    name: "post",
    namespace: "posts",
    label_field: "title",
    fields: [
      { type: "uint", name: "id", label: "ID" },
      { type: "string", name: "title", label: "Title" },
      { type: "int", name: "views", label: "Views", optional: true },
    ],
  } as unknown as SchemaDefinition;

  it("builds an object schema that skips the auto-generated PK", () => {
    const schema = createRootZodSchema(schemaDef);
    expect(schema).toBeInstanceOf(z.ZodObject);
    expect(Object.keys(schema.shape)).toContain("title");
    expect(Object.keys(schema.shape)).not.toContain("id");
  });

  it("validates good data and reports errors for bad data", () => {
    const schema = createRootZodSchema(schemaDef);

    const ok = validateFormData(schema, { title: "Hello", views: 5 });
    expect(ok.success).toBe(true);

    const bad = validateFormData(schema, { title: "" });
    expect(bad.success).toBe(false);
    if (!bad.success) {
      expect(bad.errors.issues.length).toBeGreaterThan(0);
    }
  });

  it("produces default form values for a schema", () => {
    const defaults = createDefaultFormValues(schemaDef);
    expect(defaults).toBeTypeOf("object");
    expect(defaults).not.toBeNull();
  });
});
