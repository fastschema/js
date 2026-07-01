import type { FieldDefinition } from "fastschema";

/**
 * Field types that should never be auto-picked as the display label:
 * non-textual or non-scalar values that do not render well in lists/dropdowns.
 */
const NON_LABEL_TYPES = new Set(["relation", "json", "file", "bytes", "bool"]);

/**
 * Whether a field is a scalar primitive suitable as a label fallback
 * (anything except relation/json/file/bytes/bool).
 */
export const isScalarPrimitive = (field: FieldDefinition): boolean =>
  !NON_LABEL_TYPES.has(field.type);

/**
 * Picks the best display label field from a list of fields.
 *
 * Priority:
 *  1. first short-text (`string`) field
 *  2. first scalar primitive (not relation/json/file/bytes/bool)
 *  3. first non-relation field
 *  4. "" (no suitable field)
 *
 * Returns the field name, or "" when nothing fits.
 */
export const pickLabelField = (fields: FieldDefinition[]): string => {
  const stringField = fields.find((f) => f.type === "string");
  if (stringField) {
    return stringField.name;
  }

  const scalarField = fields.find(isScalarPrimitive);
  if (scalarField) {
    return scalarField.name;
  }

  const nonRelationField = fields.find((f) => f.type !== "relation");
  if (nonRelationField) {
    return nonRelationField.name;
  }

  return "";
};
