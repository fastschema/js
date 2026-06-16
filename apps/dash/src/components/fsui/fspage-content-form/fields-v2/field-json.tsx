import { useCallback, useState } from "react";

import { Textarea } from "@/components/ui/textarea";

import { FieldWrapper } from "./field-wrapper";

import type { BaseFieldProps } from "../types";

export type FieldJsonProps = BaseFieldProps;

/**
 * FieldJson - JSON field with validation
 */
export const FieldJson = ({ fieldDef, fieldApi }: FieldJsonProps) => {
  const isInvalid =
    fieldApi.state.meta.isTouched && !fieldApi.state.meta.isValid;

  // Store raw text for display
  const [textValue, setTextValue] = useState<string>(() => {
    const val = fieldApi.state.value;
    if (val === null || val === undefined) return "";
    if (typeof val === "string") return val;
    return JSON.stringify(val, null, 2);
  });

  const [jsonError, setJsonError] = useState<string | null>(null);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      const val = e.target.value;
      setTextValue(val);

      if (val.trim() === "") {
        setJsonError(null);
        fieldApi.handleChange(null);
        return;
      }

      try {
        const parsed = JSON.parse(val);
        setJsonError(null);
        fieldApi.handleChange(parsed);
      } catch {
        setJsonError("Invalid JSON format");
        // Still update field to trigger validation
        fieldApi.handleChange(val);
      }
    },
    [fieldApi],
  );

  return (
    <FieldWrapper
      fieldDef={fieldDef}
      fieldApi={fieldApi}
      description={jsonError ?? "Enter valid JSON"}
    >
      <Textarea
        id={fieldDef.name}
        name={fieldDef.name}
        value={textValue}
        onBlur={fieldApi.handleBlur}
        onChange={handleChange}
        aria-invalid={isInvalid || !!jsonError}
        placeholder='{"key": "value"}'
        rows={6}
        className="font-mono text-sm"
      />
    </FieldWrapper>
  );
};
