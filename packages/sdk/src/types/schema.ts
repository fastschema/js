import * as z from "zod";

import { checkFieldValidation, type FieldValidation } from "./validation";

export const FIELD_NAME_REGEX = /^([a-zA-Z_]+)([a-zA-Z0-9_]*)$/;
export const FIELD_NAME_REGEX_OPTIONAL = /^$|^([a-zA-Z_]+)([a-zA-Z0-9_]*)$/;
/** The server's rule. A schema name may have characters a field name may not have. */
export const SCHEMA_NAME_REGEX = /^[\p{L}\p{N}_][\p{L}\p{N}_ -]*$/u;

export const primaryFieldTypes = [
  "uuid",
  "string",
  "int",
  "int8",
  "int16",
  "int32",
  "int64",
  "uint",
  "uint8",
  "uint16",
  "uint32",
  "uint64",
  "float32",
  "float64",
] as const;

export type PKFieldType = (typeof primaryFieldTypes)[number];

export type PKType = string | number;

export const fieldTypes = [
  ...primaryFieldTypes,
  "bool",
  "time",
  "json",
  "bytes",
  "enum",
  "text",
  "relation",
  "file",
] as const;

export const fieldTypeSchema = z.enum(fieldTypes);

export type FieldType = z.infer<typeof fieldTypeSchema>;

export const fieldEnumSchema = z.object({
  id: z.string().optional(), // optional id for internal use
  value: z.string().min(1, "Enum value is required"),
  label: z.string().min(1, "Enum label is required"),
});

export type FieldEnum = z.infer<typeof fieldEnumSchema>;

export const RELATION_TYPE_O2O = "o2o";
export const RELATION_TYPE_O2M = "o2m";
export const RELATION_TYPE_M2M = "m2m";
export const REFERENCE_OPTIONS = [
  "NO ACTION",
  "RESTRICT",
  "CASCADE",
  "SET NULL",
  "SET DEFAULT",
] as const;

export const fieldRelationSchema = z.object({
  schema: z
    .string("Relation schema is required")
    .min(1, "Relation schema is required"),
  field: z
    .string("Relation field is required")
    .min(1, "Relation field is required")
    .regex(
      FIELD_NAME_REGEX,
      "Relation field must start with a letter or underscore, using only letters, numbers, or underscores.",
    ),
  type: z.enum(
    [RELATION_TYPE_O2O, RELATION_TYPE_O2M, RELATION_TYPE_M2M],
    "Choose a relation type",
  ),
  owner: z.boolean().optional(),
  source_column: z
    .string()
    .regex(
      FIELD_NAME_REGEX_OPTIONAL,
      "Source column must start with a letter or underscore, using only letters, numbers, or underscores.",
    )
    .optional(),
  target_column: z
    .string()
    .regex(
      FIELD_NAME_REGEX_OPTIONAL,
      "Target column must start with a letter or underscore, using only letters, numbers, or underscores.",
    )
    .optional(),
  junction_table: z
    .string()
    .regex(
      FIELD_NAME_REGEX_OPTIONAL,
      "Junction table must start with a letter or underscore, using only letters, numbers, or underscores.",
    )
    .optional(),
  optional: z.boolean().optional(),
  on_delete: z.enum(REFERENCE_OPTIONS).optional(),
  on_update: z.enum(REFERENCE_OPTIONS).optional(),
});

export type FieldRelation = z.infer<typeof fieldRelationSchema>;

export const fieldDBSchema = z.object({
  attr: z.string().optional(),
  collation: z.string().optional(),
  increment: z.boolean().optional(),
  key: z.string().optional(),
});

export type FieldDB = z.infer<typeof fieldDBSchema>;

export const fieldRendererSchema = z.object({
  class: z.string().optional(),
  settings: z.record(z.string(), z.any()).optional(),
});

export type FieldRenderer = z.infer<typeof fieldRendererSchema>;

export const zoneFieldSettingsSchema = z.object({
  field: z.string(),
  renderer: z.string().optional(),
  options: z.record(z.string(), z.any()).optional(),
});

export type ZoneFieldSettings = z.infer<typeof zoneFieldSettingsSchema>;

export const fieldDefinitionSchema = z
  .object({
    type: fieldTypeSchema,
    name: z
      .string()
      .min(1, "Name is required")
      .regex(
        FIELD_NAME_REGEX,
        "Name must start with a letter or underscore, using only letters, numbers, or underscores.",
      ),
    label: z.string().min(1, "Label is required"),
    multiple: z.boolean().optional(),
    size: z.number().optional(),
    unique: z.boolean().optional(),
    optional: z.boolean().optional(),
    default: z.any().optional(),
    immutable: z.boolean().optional(),
    setter: z.string().optional(),
    getter: z.string().optional(),
    sortable: z.boolean().optional(),
    filterable: z.boolean().optional(),
    enums: z
      .array(fieldEnumSchema)
      .superRefine((enums, ctx) => {
        if (!enums || enums.length === 0) return;

        const values = enums.map((e) => e.value).filter(Boolean);
        if (values.length !== new Set(values).size) {
          ctx.addIssue({
            code: "custom",
            message: "Enum values must be unique",
          });
        }
      })
      .optional(),
    relation: fieldRelationSchema.optional(),
    db: fieldDBSchema.nullable().optional(),
    // Checked below, because only the rules that fit the type are used.
    validation: z.custom<FieldValidation>().nullish(),
    is_system_field: z.boolean().optional(),
    server_name: z
      .string()
      .regex(
        FIELD_NAME_REGEX,
        "Server name must start with a letter or underscore, using only letters, numbers, or underscores.",
      )
      .optional(),
  })
  .superRefine((field, ctx) => {
    if (field.type === "enum" && (!field.enums || field.enums.length === 0)) {
      ctx.addIssue({
        code: "custom",
        message: "Enum fields must have at least one enum value",
        path: ["enums"],
      });
    }

    if (field.type === "relation" && !field.relation?.type) {
      ctx.addIssue({
        code: "custom",
        message: "Choose a relation type",
        path: ["relation", "type"],
      });
    }

    checkFieldValidation(field, ctx);
  });

export type FieldDefinition = z.infer<typeof fieldDefinitionSchema>;

export type RelationFieldDefinition = FieldDefinition & {
  type: "relation" | "file";
  relation: FieldRelation;
};

export const fieldDefaultValues: FieldDefinition = {
  type: "string",
  name: "",
  label: "",
  optional: true,
};

/** Turns the history of the records on. The names in `exclude` are never stored. */
export const schemaVersionsSchema = z.object({
  keep: z
    .number("Enter a whole number")
    .int("Enter a whole number")
    .min(0, "Enter 0 or more")
    .optional(),
  exclude: z.array(z.string()).optional(),
});

export type SchemaVersions = z.infer<typeof schemaVersionsSchema>;

export const schemaDefinitionSchema = z
  .object({
    name: z
      .string()
      .regex(
        SCHEMA_NAME_REGEX,
        "Schema name is required and must start with a letter, number or underscore, using only letters, numbers, spaces, hyphens, or underscores.",
      ),
    namespace: z
      .string()
      .regex(
        SCHEMA_NAME_REGEX,
        "Namespace is required and must start with a letter, number or underscore, using only letters, numbers, spaces, hyphens, or underscores.",
      ),
    primary_field: z
      .string()
      .regex(
        FIELD_NAME_REGEX_OPTIONAL,
        "Primary field must start with a letter or underscore, using only letters, numbers, or underscores.",
      )
      .optional(),
    label_field: z
      .string()
      .regex(
        FIELD_NAME_REGEX_OPTIONAL,
        "Label field must start with a letter or underscore, using only letters, numbers, or underscores.",
      )
      .optional(),
    fields: z.array(fieldDefinitionSchema).superRefine((fields, ctx) => {
      if (fields.length === 0) {
        ctx.addIssue({
          code: "custom",
          message: "Schema must have at least one field",
        });
      }

      const fieldNames = fields.map((f) => f.name);
      if (fieldNames.length !== new Set(fieldNames).size) {
        ctx.addIssue({
          code: "custom",
          message: "Field names must be unique",
        });
      }
    }),
    disable_timestamp: z.boolean().optional(),
    is_system_schema: z.boolean().optional().readonly(),
    is_junction_schema: z.boolean().optional().readonly(),
    versions: schemaVersionsSchema.optional(),
    settings: z.object({
      form: z.object({
        active_view: z.string().optional().nullable(),
        hidden_fields: z.array(z.string()),
        views: z.record(
          z.string(), // view id
          z.record(
            z.string(), // zone id
            z.array(zoneFieldSettingsSchema), // zone field settings
          ),
        ),
      }),
      list: z.object({
        active_view: z.string(),
        views: z.record(
          z.string(), // view id
          z.array(
            z.object({
              field: z.string(), // field name
              invisible: z.boolean().optional(),
              sortable: z.boolean().optional(),
              filterable: z.boolean().optional(),
              max_width: z.number().optional(),
            }),
          ),
        ),
      }),
    }),
  })
  .superRefine((schema, ctx) => {
    if (schema.fields.length > 0) {
      const labelField = schema.label_field;
      const primaryField = schema.primary_field;
      const fieldMap = new Map(
        schema.fields.map((field) => [field.name, field]),
      );

      if (primaryField && primaryField !== "id") {
        const primaryFieldDefinition = fieldMap.get(primaryField);
        if (!primaryFieldDefinition) {
          ctx.addIssue({
            code: "custom",
            message: `Primary field "${primaryField}" does not exist in fields`,
            path: ["fields"],
          });
        } else if (
          !primaryFieldTypes.includes(
            primaryFieldDefinition.type as PKFieldType,
          )
        ) {
          ctx.addIssue({
            code: "custom",
            message: `Primary field "${primaryField}" must be one of the following types: ${primaryFieldTypes.join(", ")}`,
            path: ["fields"],
          });
        }
      }

      if (labelField) {
        const fieldNames = schema.fields.map((f) => f.name);
        if (!fieldNames.includes(labelField)) {
          ctx.addIssue({
            code: "custom",
            message: `Label field "${labelField}" does not exist in fields`,
            path: ["fields"],
          });
        }
      }
    }
  });

export type SchemaDefinition = z.infer<typeof schemaDefinitionSchema>;

export const schemaDefinitionDefaultValues: SchemaDefinition = {
  name: "",
  namespace: "",
  primary_field: "",
  label_field: "",
  fields: [],
  disable_timestamp: false,
  settings: {
    form: {
      active_view: null,
      hidden_fields: [],
      views: {},
    },
    list: {
      active_view: "default",
      views: {
        default: [],
      },
    },
  },
};

export const renameItemSchema = z.object({
  from: z.string(),
  to: z.string(),
});

export type RenameItem = z.infer<typeof renameItemSchema>;

export const schemaUpdateDataSchema = z.object({
  schema: schemaDefinitionSchema,
  rename_fields: z.array(renameItemSchema).optional(),
});

export type SchemaUpdateData = z.infer<typeof schemaUpdateDataSchema>;
