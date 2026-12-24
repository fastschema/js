import { isUserProvidedPrimaryOnCreate } from "../helpers";

import { InvalidJson, parseJsonInput } from "./json";
import {
  defaultSchemaGeneratorOptions,
  getDefaultValueForType,
  type SchemaGeneratorOptions,
} from "./utils";

import type { FieldDefinition, SchemaDefinition } from "../types";
import type * as z from "zod";

/** The default of a JSON field is written as text in the schema editor. */
const defaultOf = (field: FieldDefinition): unknown => {
  if (field.type !== "json" || typeof field.default !== "string") {
    return field.default;
  }
  const value = parseJsonInput(field.default);
  return value instanceof InvalidJson ? field.default : value;
};

export function createDefaultFormValues<T extends z.ZodObject = z.ZodObject>(
  schemaDef: SchemaDefinition,
  initialData?: z.infer<T>,
  options: SchemaGeneratorOptions = {},
): z.infer<T> {
  const mergedOptions = { ...defaultSchemaGeneratorOptions, ...options };
  const pkFieldName = schemaDef.primary_field || "id";
  const defaults: Record<string, unknown> = {};
  if (initialData?.[pkFieldName] !== undefined) {
    defaults[pkFieldName] = initialData[pkFieldName];
  }

  for (const field of schemaDef.fields) {
    const naturalPkOnCreate = isUserProvidedPrimaryOnCreate(
      field,
      pkFieldName,
      options.isEditing,
    );

    if (field.immutable && !naturalPkOnCreate) {
      continue;
    }

    if (field.type === "relation" && !mergedOptions.withRelations) {
      continue;
    }

    if (field.type === "file" && !mergedOptions.withFiles) {
      continue;
    }

    if (options.mutableFields && !options.mutableFields.includes(field.name)) {
      continue;
    }

    // The field default is for new records only. The server leaves null values
    // out, so for an existing record a missing value means null, not "unset".
    defaults[field.name] =
      initialData?.[field.name] ??
      (options.isEditing ? undefined : defaultOf(field)) ??
      getDefaultValueForType(field);
  }

  return defaults as z.infer<T>;
}

export type InferGeneratedSchema<T extends z.ZodType> = z.infer<T>;

export function validateFormData<T extends z.ZodType>(
  schema: T,
  data: unknown,
):
  | { success: true; data: z.infer<T> }
  | { success: false; errors: z.ZodError } {
  const result = schema.safeParse(data);

  if (result.success) {
    return { success: true, data: result.data };
  }

  return { success: false, errors: result.error };
}
