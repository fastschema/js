import { usedRules, type FieldDefinition } from "fastschema";

/**
 * The value for the text of an input. An empty text is not a UUID and can break the
 * rules of a field, but an optional field may have no value.
 */
export const textValue = (
  fieldDef: FieldDefinition,
  text: string,
): string | null => {
  if (text !== "" || !fieldDef.optional) return text;
  const { min_length, pattern, not_empty } = usedRules(fieldDef) ?? {};
  return fieldDef.type === "uuid" || min_length || pattern || not_empty
    ? null
    : text;
};
