import { z } from "zod";
import { describe, expect, it } from "vitest";

import {
  applyIntegerConstraints,
  createDefaultFormValues,
  createFieldZodSchema,
  createRootZodSchema,
  hasUnsafeNumber,
  parseJsonInput,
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

  it("asks for a required number that was cleared", () => {
    const schema = createFieldZodSchema({
      ...optionalIntField,
      optional: false,
    });
    expect(schema.safeParse(null).error?.issues[0].message).toBe(
      "This field is required",
    );
    expect(schema.safeParse("x").error?.issues[0].message).toBe("Invalid type");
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

describe("JSON input", () => {
  const schema = createFieldZodSchema({
    type: "json",
    name: "meta",
    label: "Meta",
    optional: true,
  });

  it.each(['"text"', "[1, 2]", '{"a": null}', "false", "0", "", " "])(
    "accepts %j",
    (text) => {
      expect(schema.safeParse(parseJsonInput(text)).success).toBe(true);
    },
  );

  it.each([
    ["{", "Invalid JSON format"],
    ["text", "Invalid JSON format"],
    ['{"a": 9007199254740993}', "Numbers above 9007199254740991"],
  ])("rejects %j", (text, message) => {
    const { error } = schema.safeParse(parseJsonInput(text));
    expect(JSON.stringify(error?.issues)).toContain(message);
  });

  it("accepts a value that is a string", () => {
    expect(schema.safeParse("not JSON by itself").success).toBe(true);
  });

  it("finds a number that JavaScript has rounded", () => {
    expect(hasUnsafeNumber({ a: [{ b: 9007199254740993 }] })).toBe(true);
    expect(hasUnsafeNumber({ a: [1, 1.5, "9007199254740993", null] })).toBe(
      false,
    );
  });

  it("uses the default of the schema as a value, not as text", () => {
    const values = createDefaultFormValues({
      name: "post",
      namespace: "posts",
      label_field: "meta",
      fields: [
        { type: "json", name: "meta", label: "Meta", default: '{"a": 1}' },
      ],
    });
    expect(values.meta).toEqual({ a: 1 });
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

describe("createDefaultFormValues and falsy values", () => {
  const schemaDef = {
    name: "post",
    namespace: "posts",
    fields: [
      { type: "uuid", name: "id", label: "ID", immutable: true },
      { type: "int", name: "views", label: "Views", optional: true },
      {
        type: "int",
        name: "count",
        label: "Count",
        optional: true,
        default: 5,
      },
      {
        type: "bool",
        name: "flag",
        label: "Flag",
        optional: true,
        default: true,
      },
      {
        type: "string",
        name: "note",
        label: "Note",
        optional: true,
        default: "x",
      },
      { type: "json", name: "meta", label: "Meta", optional: true },
    ],
  } as unknown as SchemaDefinition;
  const falsy = { id: "a", views: 0, count: 0, flag: false, note: "", meta: 0 };

  it("keeps the stored falsy values of an existing record", () => {
    expect(
      createDefaultFormValues(schemaDef, falsy, { isEditing: true }),
    ).toEqual(falsy);
  });

  it("does not put the field default into an existing record", () => {
    // The server leaves null values out of the response.
    expect(
      createDefaultFormValues(
        schemaDef,
        { id: "a", count: null },
        { isEditing: true },
      ),
    ).toEqual({
      id: "a",
      views: null,
      count: null,
      flag: null,
      note: null,
      meta: null,
    });
  });

  it("uses the field default on create, unless a value is given", () => {
    expect(createDefaultFormValues(schemaDef, { flag: false })).toEqual({
      views: null,
      count: 5,
      flag: false,
      note: "x",
      meta: null,
    });
  });
});
