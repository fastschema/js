import { describe, expect, it } from "vitest";

import {
  createDefaultFormValues,
  createRootZodSchema,
  isUserProvidedPrimaryOnCreate,
} from "src";

import type { FieldDefinition, SchemaDefinition } from "src";

const naturalPkField: FieldDefinition = {
  type: "string",
  name: "code",
  label: "Code",
  immutable: true,
  unique: true,
} as unknown as FieldDefinition;

const uuidPkField: FieldDefinition = {
  type: "uuid",
  name: "id",
  label: "ID",
} as unknown as FieldDefinition;

const otherImmutable: FieldDefinition = {
  type: "string",
  name: "locked",
  label: "Locked",
  immutable: true,
} as unknown as FieldDefinition;

const naturalPkSchema: SchemaDefinition = {
  name: "country",
  namespace: "countries",
  primary_field: "code",
  label_field: "code",
  fields: [
    naturalPkField,
    { type: "string", name: "title", label: "Title" },
    otherImmutable,
  ],
} as unknown as SchemaDefinition;

const uuidPkSchema: SchemaDefinition = {
  name: "post",
  namespace: "posts",
  label_field: "title",
  fields: [uuidPkField, { type: "string", name: "title", label: "Title" }],
} as unknown as SchemaDefinition;

describe("isUserProvidedPrimaryOnCreate", () => {
  it("is true for a natural string PK on create", () => {
    expect(isUserProvidedPrimaryOnCreate(naturalPkField, "code", false)).toBe(
      true,
    );
  });

  it("is false for the same PK on edit", () => {
    expect(isUserProvidedPrimaryOnCreate(naturalPkField, "code", true)).toBe(
      false,
    );
  });

  it("is false when isEditing is omitted (back-compat default)", () => {
    expect(isUserProvidedPrimaryOnCreate(naturalPkField, "code")).toBe(false);
  });

  it("is false for an auto-generated uuid PK", () => {
    expect(isUserProvidedPrimaryOnCreate(uuidPkField, "id", false)).toBe(false);
  });

  it("is false for a non-primary immutable field", () => {
    expect(isUserProvidedPrimaryOnCreate(otherImmutable, "code", false)).toBe(
      false,
    );
  });
});

describe("createRootZodSchema with natural PK", () => {
  it("includes a natural PK as a required field on create", () => {
    const schema = createRootZodSchema(naturalPkSchema, { isEditing: false });
    expect(Object.keys(schema.shape)).toContain("code");
    // required: empty string must fail
    expect(schema.shape.code.safeParse("").success).toBe(false);
    expect(schema.shape.code.safeParse("vn").success).toBe(true);
    // other immutable field stays excluded
    expect(Object.keys(schema.shape)).not.toContain("locked");
  });

  it("excludes the natural PK on edit", () => {
    const schema = createRootZodSchema(naturalPkSchema, { isEditing: true });
    expect(Object.keys(schema.shape)).not.toContain("code");
  });

  it("keeps an auto-generated uuid PK hidden in both modes", () => {
    expect(
      Object.keys(createRootZodSchema(uuidPkSchema, { isEditing: false }).shape),
    ).not.toContain("id");
    expect(
      Object.keys(createRootZodSchema(uuidPkSchema, { isEditing: true }).shape),
    ).not.toContain("id");
  });
});

describe("createDefaultFormValues with natural PK", () => {
  it("provides an empty controlled default for the natural PK on create", () => {
    const defaults = createDefaultFormValues(naturalPkSchema, undefined, {
      isEditing: false,
    });
    expect(defaults).toHaveProperty("code", "");
  });

  it("does not add the natural PK default on edit", () => {
    const defaults = createDefaultFormValues(
      naturalPkSchema,
      { code: "vn" } as Record<string, unknown>,
      { isEditing: true },
    );
    // present because it came from initialData PK handling, not field loop
    expect(defaults).toHaveProperty("code", "vn");
  });
});
