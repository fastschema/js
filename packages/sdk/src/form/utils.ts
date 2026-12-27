import type { FieldDefinition, FieldType } from "../types";
import type * as z from "zod";

/**
 * Options for generating a Zod schema from a FastSchema field definition.
 */
export interface SchemaGeneratorOptions {
  mutableFields?: readonly string[];

  /**
   * Whether the form is editing an existing record (vs creating a new one).
   * On create, a natural (user-provided) primary key is rendered as an editable
   * input; on edit it stays immutable/hidden.
   * @default false
   */
  isEditing?: boolean;

  /**
   * Whether to include relation fields in the generated schema.
   * @default false
   */
  withRelations?: boolean;

  /**
   * Whether to include file fields in the generated schema.
   * @default true
   */
  withFiles?: boolean;

  /**
   * The values of the record that is edited. The server checks the rules of a field
   * only if an update has its value, so a value that is still the same is not checked:
   * it can be older than the rules.
   */
  loadedValues?: Record<string, unknown>;

  /**
   * Custom error messages for field validation.
   */
  messages?: {
    required?: string;
    invalidType?: string;
    minLength?: string;
    maxLength?: string;
    invalidEnum?: string;
    invalidUuid?: string;
    invalidDate?: string;
    invalidJson?: string;
  };

  /**
   * Transform function to apply to all string fields.
   */
  stringTransform?: (value: string) => string;
}

/**
 * Default options for schema generation.
 */
export const defaultSchemaGeneratorOptions: SchemaGeneratorOptions = {
  withRelations: false,
  withFiles: true,
  messages: {
    required: "This field is required",
    invalidType: "Invalid type",
    minLength: "Value is too short",
    maxLength: "Value is too long",
    invalidEnum: "Invalid option selected",
    invalidUuid: "Invalid UUID format",
    invalidDate: "Invalid date format",
    invalidJson: "Invalid JSON format",
  },
};

/**
 * Applies integer range constraints based on the specific integer type.
 */
export function applyIntegerConstraints(
  type: string,
  schema: z.ZodType,
): z.ZodType {
  const numSchema = schema as z.ZodNumber;
  let result = numSchema.int({ message: "Must be an integer" });

  switch (type) {
    case "int8": {
      result = result.min(-128).max(127);
      break;
    }
    case "int16": {
      result = result.min(-32768).max(32767);
      break;
    }
    case "int32": {
      result = result.min(-2147483648).max(2147483647);
      break;
    }
    case "uint8": {
      result = result.min(0).max(255);
      break;
    }
    case "uint16": {
      result = result.min(0).max(65535);
      break;
    }
    case "uint32": {
      result = result.min(0).max(4294967295);
      break;
    }
    case "uint":
    case "uint64": {
      result = result.min(0);
      break;
    }
    // int, int64 - no specific constraints needed beyond integer
  }

  return result;
}

/**
 * Gets the default value for a field based on its type.
 */
export function getDefaultValueForType(field: FieldDefinition): unknown {
  const type: FieldType = field.type;

  // Handle multiple fields (arrays)
  if (field.multiple) {
    return [];
  }

  // Handle optional fields
  if (field.optional) {
    return null;
  }

  switch (type) {
    case "string":
    case "text":
    case "uuid": {
      return "";
    }
    case "int":
    case "int8":
    case "int16":
    case "int32":
    case "int64":
    case "uint":
    case "uint8":
    case "uint16":
    case "uint32":
    case "uint64":
    case "float32":
    case "float64": {
      return 0;
    }
    case "bool": {
      return false;
    }
    case "time":
    case "json":
    case "bytes": {
      return null;
    }
    case "enum": {
      // Return first enum value as default if available
      if (field.enums && field.enums.length > 0) {
        return field.enums[0].value;
      }
      return "";
    }
    case "relation": {
      if (field.relation?.type === "o2o") {
        return null;
      }
      return [];
    }
    case "file": {
      return null;
    }
    default: {
      return null;
    }
  }
}

/**
 * Determines the appropriate HTML input type for a field.
 * Useful for rendering basic form inputs.
 */
export function getInputTypeForField(
  field: FieldDefinition,
):
  | "text"
  | "number"
  | "checkbox"
  | "select"
  | "textarea"
  | "date"
  | "file"
  | "hidden" {
  switch (field.type) {
    case "string":
    case "uuid": {
      return "text";
    }
    case "text": {
      return "textarea";
    }
    case "int":
    case "int8":
    case "int16":
    case "int32":
    case "int64":
    case "uint":
    case "uint8":
    case "uint16":
    case "uint32":
    case "uint64":
    case "float32":
    case "float64": {
      return "number";
    }
    case "bool": {
      return "checkbox";
    }
    case "time": {
      return "date";
    }
    case "enum": {
      return "select";
    }
    case "file": {
      return "file";
    }
    case "json":
    case "bytes": {
      return "textarea";
    }
    case "relation": {
      return "select";
    }
    default: {
      return "text";
    }
  }
}
