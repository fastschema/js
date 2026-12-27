import { dequal } from "dequal";
import { getInvalidFields } from "fastschema";

import type * as z from "zod";

type Values = Record<string, unknown>;

/** The values that the server refused, with its messages. */
export type RefusedValues = Map<string, { value: unknown; messages: string[] }>;

/**
 * Remembers the values that an error of the server is about. The error of a field
 * that was not sent is left out: the user could not correct it here.
 */
export const rememberRefused = (
  refused: RefusedValues,
  error: unknown,
  sent: Values,
) => {
  refused.clear();
  for (const { field, message } of getInvalidFields(error)) {
    if (!(field in sent)) continue;
    const { messages = [] } = refused.get(field) ?? {};
    refused.set(field, {
      value: sent[field],
      messages: [...messages, message],
    });
  }
};

/**
 * The schema of a form that also refuses what the server refused. A value is
 * forgotten as soon as it is changed, only the server knows if the new one is right.
 */
export const withRefusedValues = <T extends z.ZodObject>(
  schema: T,
  refused: RefusedValues,
) => {
  const standard = schema["~standard"];
  return {
    "~standard": {
      ...standard,
      validate: (values: Values) => {
        const result = standard.validate(values);
        if (result instanceof Promise) return result;

        const issues = [...(result.issues ?? [])];
        for (const [name, { value, messages }] of refused) {
          if (dequal(values[name], value)) {
            issues.push(
              ...messages.map((message) => ({ message, path: [name] })),
            );
          } else {
            refused.delete(name);
          }
        }
        return issues.length > 0 ? { issues } : result;
      },
    },
  };
};
