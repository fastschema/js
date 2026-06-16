import * as z from "zod";

import type { FieldDefinition, SchemaDefinition } from "fastschema";

/**
 * Create a human-readable label from field name
 */
function slugToTitle(slug: string): string {
  return slug.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
}

/**
 * Create Zod schema for a string field
 */
function createStringSchema(fieldDef: FieldDefinition): z.ZodTypeAny {
  let schema = z.string();

  if (!fieldDef.optional) {
    schema = schema.trim().min(1, {
      message: `${slugToTitle(fieldDef.name)} is required`,
    }) as typeof schema;
  }

  if (fieldDef.size > 0) {
    schema = schema.max(fieldDef.size, {
      message: `${slugToTitle(fieldDef.name)} must be at most ${fieldDef.size} characters`,
    }) as typeof schema;
  }

  return schema;
}

/**
 * Create Zod schema for an integer field
 */
function createIntSchema(fieldDef: FieldDefinition): z.ZodTypeAny {
  const label = slugToTitle(fieldDef.name);

  let schema = z.coerce
    .number({
      required_error: `${label} is required`,
      invalid_type_error: `${label} must be an integer`,
    })
    .int({
      message: `${label} must be an integer`,
    });

  // Add constraints based on int type
  switch (fieldDef.type) {
    case "int8": {
      schema = schema.min(-128).max(127);
      break;
    }
    case "int16": {
      schema = schema.min(-32768).max(32767);
      break;
    }
    case "int32": {
      schema = schema.min(-2147483648).max(2147483647);
      break;
    }
    // int64 and int have no JS number constraints
  }

  return schema;
}

/**
 * Create Zod schema for an unsigned integer field
 */
function createUintSchema(fieldDef: FieldDefinition): z.ZodTypeAny {
  const label = slugToTitle(fieldDef.name);

  let schema = z
    .number({
      required_error: `${label} is required`,
      invalid_type_error: `${label} must be a positive integer`,
    })
    .nonnegative({
      message: `${label} must be a positive integer`,
    });

  // Add constraints based on uint type
  switch (fieldDef.type) {
    case "uint8": {
      schema = schema.max(255);
      break;
    }
    case "uint16": {
      schema = schema.max(65535);
      break;
    }
    case "uint32": {
      schema = schema.max(4294967295);
      break;
    }
    // uint64 and uint have no practical JS number constraints
  }

  return schema;
}

/**
 * Create Zod schema for a float field
 */
function createFloatSchema(fieldDef: FieldDefinition): z.ZodTypeAny {
  const label = slugToTitle(fieldDef.name);

  return z.coerce.number({
    required_error: `${label} is required`,
    invalid_type_error: `${label} must be a number`,
  });
}

/**
 * Create Zod schema for a boolean field
 */
function createBoolSchema(): z.ZodTypeAny {
  return z.boolean();
}

/**
 * Create Zod schema for a time field
 */
function createTimeSchema(): z.ZodTypeAny {
  return z.string();
}

/**
 * Create Zod schema for a JSON field
 */
function createJsonSchema(): z.ZodTypeAny {
  return z.any();
}

/**
 * Create Zod schema for an enum field
 */
function createEnumSchema(fieldDef: FieldDefinition): z.ZodTypeAny {
  const enumValues = fieldDef.enums?.map(({ value }) => value) ?? [];

  if (enumValues.length === 0) {
    return z.string();
  }

  const [first, ...rest] = enumValues;
  return z.enum([first, ...rest]);
}

/**
 * Relation value types for Zod validation
 */
const relationSingleZodObject = z
  .object({
    id: z.number().optional(),
  })
  .optional()
  .nullable();

const relationArrayZodObject = z
  .union([
    z.array(z.object({ id: z.number() })),
    z.object({
      $nochange: z.boolean().optional(),
      $add: z.array(z.any()).optional(),
      $clear: z.array(z.any()).optional(),
    }),
  ])
  .optional()
  .nullable();

/**
 * Create Zod schema for a relation field
 */
function createRelationSchema(fieldDef: FieldDefinition): z.ZodTypeAny {
  const isArray =
    fieldDef.multiple ||
    fieldDef.relation?.type === "m2m" ||
    (fieldDef.relation?.type === "o2m" && fieldDef.relation?.owner);

  return isArray ? relationArrayZodObject : relationSingleZodObject;
}

/**
 * Create Zod schema for a single field definition
 */
export function createFieldZodSchema(fieldDef: FieldDefinition): z.ZodTypeAny {
  let schema: z.ZodTypeAny;

  switch (fieldDef.type) {
    case "string":
    case "text":
    case "uuid":
    case "bytes": {
      schema = createStringSchema(fieldDef);
      break;
    }

    case "int":
    case "int8":
    case "int16":
    case "int32":
    case "int64": {
      schema = createIntSchema(fieldDef);
      break;
    }

    case "uint":
    case "uint8":
    case "uint16":
    case "uint32":
    case "uint64": {
      schema = createUintSchema(fieldDef);
      break;
    }

    case "float32":
    case "float64": {
      schema = createFloatSchema(fieldDef);
      break;
    }

    case "bool": {
      schema = createBoolSchema();
      break;
    }

    case "time": {
      schema = createTimeSchema();
      break;
    }

    case "json": {
      schema = createJsonSchema();
      break;
    }

    case "enum": {
      schema = createEnumSchema(fieldDef);
      break;
    }

    case "relation":
    case "file": {
      schema = createRelationSchema(fieldDef);
      break;
    }

    default: {
      schema = z.any();
    }
  }

  // Handle optional fields
  if (fieldDef.optional) {
    schema = schema.nullable().optional();
  }

  return schema;
}

/**
 * Create a Zod object schema for an entire schema definition
 */
export function createSchemaZodObject(
  schemaDefinition: SchemaDefinition,
): z.ZodObject<Record<string, z.ZodTypeAny>> {
  const shape: Record<string, z.ZodTypeAny> = {};

  for (const fieldDef of schemaDefinition.fields) {
    // Skip locked fields (system-managed)
    if (fieldDef.is_system_field) {
      continue;
    }

    shape[fieldDef.name] = createFieldZodSchema(fieldDef);
  }

  return z.object(shape);
}

/**
 * Get default value for a field based on its type and definition
 */
export function getFieldDefaultValue(
  fieldDef: FieldDefinition,
  existingValue?: unknown,
): unknown {
  // If we have an existing value, use it
  if (existingValue !== undefined) {
    return existingValue;
  }

  // Use field's default value if defined
  if (fieldDef.default !== undefined && fieldDef.default !== "") {
    switch (fieldDef.type) {
      case "int":
      case "int8":
      case "int16":
      case "int32":
      case "int64":
      case "uint":
      case "uint8":
      case "uint16":
      case "uint32":
      case "uint64": {
        return Number.parseInt(fieldDef.default, 10);
      }

      case "float32":
      case "float64": {
        return Number.parseFloat(fieldDef.default);
      }

      case "bool": {
        return fieldDef.default === "true";
      }

      case "json": {
        try {
          return JSON.parse(fieldDef.default);
        } catch {
          return "";
        }
      }

      case "time": {
        return new Date(fieldDef.default);
      }

      default: {
        return fieldDef.default;
      }
    }
  }

  // Type-specific defaults
  switch (fieldDef.type) {
    case "bool": {
      return false;
    }

    case "enum": {
      return fieldDef.enums?.[0]?.value ?? "";
    }

    case "relation":
    case "file": {
      const isArray =
        fieldDef.multiple ||
        fieldDef.relation?.type === "m2m" ||
        (fieldDef.relation?.type === "o2m" && fieldDef.relation?.owner);
      return isArray ? [] : fieldDef.optional ? null : undefined;
    }

    case "time": {
      return undefined;
    }

    default: {
      return "";
    }
  }
}

/**
 * Create default values object for a schema
 */
export function createSchemaDefaultValues(
  schemaDefinition: SchemaDefinition,
  existingContent?: Record<string, unknown>,
): Record<string, unknown> {
  const defaults: Record<string, unknown> = {};

  for (const fieldDef of schemaDefinition.fields) {
    if (fieldDef.is_system_field) {
      continue;
    }

    defaults[fieldDef.name] = getFieldDefaultValue(
      fieldDef,
      existingContent?.[fieldDef.name],
    );
  }

  return defaults;
}
