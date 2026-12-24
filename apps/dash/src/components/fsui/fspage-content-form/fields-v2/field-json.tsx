import { hasUnsafeNumber, InvalidJson, parseJsonInput } from "fastschema";
import { useState } from "react";

import { Textarea } from "@/components/ui/textarea";

import { FieldWrapper } from "./field-wrapper";

import type { BaseFieldProps } from "../types";

export type FieldJsonProps = BaseFieldProps;

const toText = (value: unknown): string => {
  if (value === null || value === undefined) return "";
  if (value instanceof InvalidJson) return value.text;
  return JSON.stringify(value, null, 2);
};

/**
 * FieldJson - JSON field with validation
 */
export const FieldJson = ({ fieldDef, fieldApi }: FieldJsonProps) => {
  const isInvalid =
    fieldApi.state.meta.isTouched && !fieldApi.state.meta.isValid;

  // The text as it was typed. Formatting the value again would move the cursor.
  const [text, setText] = useState(() => toText(fieldApi.state.value));
  const [isLocked] = useState(() => hasUnsafeNumber(fieldApi.state.value));

  return (
    <FieldWrapper
      fieldDef={fieldDef}
      fieldApi={fieldApi}
      description={
        isLocked
          ? "Read-only: this value has a number that is too large to be shown exactly. Saving the record does not change it."
          : "Enter valid JSON"
      }
    >
      <Textarea
        id={fieldDef.name}
        name={fieldDef.name}
        value={text}
        readOnly={isLocked}
        onBlur={fieldApi.handleBlur}
        onChange={(e) => {
          setText(e.target.value);
          fieldApi.handleChange(parseJsonInput(e.target.value));
        }}
        aria-invalid={isInvalid}
        placeholder='{"key": "value"}'
        rows={6}
        className="font-mono text-sm"
      />
    </FieldWrapper>
  );
};
