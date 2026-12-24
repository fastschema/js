import { Input } from "@/components/ui/input";

import { FieldWrapper } from "./field-wrapper";

import type { BaseFieldProps } from "../types";

export type FieldInputProps = BaseFieldProps;

/**
 * FieldInput - Default text input field
 */
export const FieldInput = ({ fieldDef, fieldApi }: FieldInputProps) => {
  const isInvalid =
    fieldApi.state.meta.isTouched && !fieldApi.state.meta.isValid;
  const value = (fieldApi.state.value as string) ?? "";
  const isOptionalUuid = fieldDef.type === "uuid" && fieldDef.optional;

  return (
    <FieldWrapper
      fieldDef={fieldDef}
      fieldApi={fieldApi}
      description={
        fieldDef.type === "uuid" ? "UUID format required" : undefined
      }
    >
      <Input
        id={fieldDef.name}
        name={fieldDef.name}
        type="text"
        value={value}
        onBlur={fieldApi.handleBlur}
        onChange={(e) =>
          // An empty text is not a UUID, but an optional one may be missing.
          fieldApi.handleChange(
            e.target.value === "" && isOptionalUuid ? null : e.target.value,
          )
        }
        aria-invalid={isInvalid}
        placeholder={`Enter ${fieldDef.label.toLowerCase()}...`}
        maxLength={fieldDef.size}
        autoComplete="on"
      />
    </FieldWrapper>
  );
};
