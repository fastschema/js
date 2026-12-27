import {
  isTextRuleType,
  usedRules,
  type FieldDefinition,
  type InvalidField,
  type ValidationRule,
} from "../types";

import { isUnsafeNumber } from "./json";
import { matchesPattern } from "./pattern";

// The white space of the server. The one of trim() is not the same.
const BLANK =
  /^[\t-\r \u0085\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000]*$/;

const characters = (count: number) =>
  count === 1 ? "1 character" : `${count} characters`;

/**
 * The rules of a field that a value breaks, with the messages of the server. What
 * JavaScript cannot check is left to the server: patterns with a syntax it does not
 * know, and numbers that it rounds.
 */
export const checkFieldRules = (
  field: Pick<FieldDefinition, "type" | "name" | "label" | "validation">,
  value: unknown,
): InvalidField[] => {
  const rules = usedRules(field);
  if (!rules || value === null || value === undefined) return [];
  if (Array.isArray(value)) {
    const invalid = value.flatMap((item) => checkFieldRules(field, item));
    return invalid.filter(
      ({ rule }, index) => invalid.findIndex((i) => i.rule === rule) === index,
    );
  }

  const broken = (rule: ValidationRule, text: string): InvalidField => ({
    field: field.name,
    rule,
    message: `${field.label || field.name} ${text}`,
    params: { [rule]: rules[rule as keyof typeof rules] },
  });

  if (!isTextRuleType(field.type)) {
    if (typeof value !== "number" || isUnsafeNumber(value)) return [];
    const { min, max } = rules;
    if (typeof min === "number" && !isUnsafeNumber(min) && value < min) {
      return [broken("min", `must be at least ${min}`)];
    }
    return typeof max === "number" && !isUnsafeNumber(max) && value > max
      ? [broken("max", `must be at most ${max}`)]
      : [];
  }

  if (typeof value !== "string") return [];
  if (rules.not_empty && BLANK.test(value)) {
    return [broken("not_empty", "must not be empty")];
  }

  const { min_length, max_length, pattern, message } = rules;
  const length = Array.from(value).length;
  const invalid: InvalidField[] = [];
  if (typeof min_length === "number" && length < min_length) {
    invalid.push(
      broken("min_length", `must have at least ${characters(min_length)}`),
    );
  }
  if (typeof max_length === "number" && length > max_length) {
    invalid.push(
      broken("max_length", `must have at most ${characters(max_length)}`),
    );
  }
  if (pattern && matchesPattern(pattern, value) === false) {
    const item = broken("pattern", "does not have the expected format");
    invalid.push(message ? { ...item, message } : item);
  }
  return invalid;
};
