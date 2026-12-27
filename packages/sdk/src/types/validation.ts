import * as z from "zod";

import type { FieldType } from "./schema";

/** The server refuses longer patterns. It counts bytes. */
export const MAX_PATTERN_LENGTH = 1000;

const lengthSchema = (label: string) => {
  const message = `${label} must be a whole number of 0 or more`;
  return z.int(message).min(0, message).nullish();
};

const boundSchema = (label: string) =>
  z.number(`${label} must be a number`).nullish();

/** The rules for the values of a field. A rule that is missing or null is not used. */
export const fieldValidationSchema = z.object({
  /** For string and text fields, in Unicode characters. */
  min_length: lengthSchema("Minimum length"),
  max_length: lengthSchema("Maximum length"),
  /** For number fields. */
  min: boundSchema("Minimum"),
  max: boundSchema("Maximum"),
  /** For string and text fields: an RE2 pattern that the value has to contain. */
  pattern: z
    .string()
    .refine(
      (value) => new TextEncoder().encode(value).length <= MAX_PATTERN_LENGTH,
      {
        message: `Pattern must have at most ${MAX_PATTERN_LENGTH} bytes`,
      },
    )
    .nullish(),
  /** For string and text fields: refuses a value that is empty or only white space. */
  not_empty: z.boolean().nullish(),
  /** Replaces the error message of the pattern. */
  message: z.string().nullish(),
});

export type FieldValidation = z.infer<typeof fieldValidationSchema>;

export type ValidationRule =
  | "min_length"
  | "max_length"
  | "min"
  | "max"
  | "pattern"
  | "not_empty"
  | "type";

/** A rule that a value breaks, as the server reports it. */
export interface InvalidField {
  field: string;
  rule: ValidationRule;
  message: string;
  params?: Partial<Record<ValidationRule, unknown>>;
}

/** The code of the error for a record that breaks the rules of its fields. */
export const VALIDATION_FAILED = "VALIDATION_FAILED";

export const isTextRuleType = (type: FieldType): boolean =>
  type === "string" || type === "text";

export const isNumberRuleType = (type: FieldType): boolean =>
  /^(u?int|float)\d*$/.test(type);

const isIntegerRuleType = (type: FieldType): boolean => /^u?int\d*$/.test(type);

/**
 * The rules that are set and fit the type of the field, or undefined if there are
 * none. The server refuses a schema with rules that do not fit.
 */
export const usedRules = (field: {
  type: FieldType;
  validation?: FieldValidation | null;
}): FieldValidation | undefined => {
  const { min_length, max_length, min, max, pattern, not_empty, message } =
    field.validation ?? {};
  let rules: FieldValidation = {};
  if (isTextRuleType(field.type)) {
    rules = {
      min_length,
      max_length,
      pattern,
      not_empty,
      message: pattern ? message : undefined,
    };
  } else if (isNumberRuleType(field.type)) {
    rules = { min, max };
  }

  const used = Object.entries(rules).filter(
    ([, value]) =>
      value !== undefined && value !== null && value !== "" && value !== false,
  );
  return used.length > 0
    ? (Object.fromEntries(used) as FieldValidation)
    : undefined;
};

/** Adds the mistakes in the rules of a field to the result of its schema. */
export const checkFieldValidation = (
  field: { type: FieldType; validation?: FieldValidation | null },
  ctx: z.RefinementCtx,
) => {
  const rules = usedRules(field);
  if (!rules) return;

  for (const issue of fieldValidationSchema.safeParse(rules).error?.issues ??
    []) {
    ctx.addIssue({
      code: "custom",
      message: issue.message,
      path: ["validation", ...issue.path],
    });
  }

  // The digits are already lost when the schema is read from the server. The server
  // compares floats with the same number that the browser has.
  if (isIntegerRuleType(field.type)) {
    for (const [rule, label] of [
      ["min", "Minimum"],
      ["max", "Maximum"],
    ] as const) {
      const bound = rules[rule];
      if (Number.isInteger(bound) && !Number.isSafeInteger(bound)) {
        ctx.addIssue({
          code: "custom",
          message: `${label}: integers beyond ${Number.MAX_SAFE_INTEGER} are rounded in the browser. To keep this one, change the schema in its file or with the API. To save it here, use a smaller number`,
          path: ["validation", rule],
        });
      }
    }
  }

  for (const [low, high, message] of [
    [
      "min_length",
      "max_length",
      "Maximum length must not be less than the minimum length",
    ],
    ["min", "max", "Maximum must not be less than the minimum"],
  ] as const) {
    const [from, to] = [rules[low], rules[high]];
    if (typeof from === "number" && typeof to === "number" && from > to) {
      ctx.addIssue({ code: "custom", message, path: ["validation", high] });
    }
  }
};
