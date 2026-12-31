import { Input } from "@/components/ui/input";

import { controlProps } from "./control-props";
import { FieldWrapper } from "./field-wrapper";
import { textValue } from "./text-value";

import type { BaseFieldProps } from "../types";

export type FieldStringProps = BaseFieldProps;

/**
 * FieldString - Default string field (simple text input)
 * For specialized string variants, use:
 * - FieldInput: Basic text input
 * - FieldTextarea: Multi-line textarea
 * - FieldPassword: Password input with show/hide toggle
 * - FieldColorPicker: Color picker with popover
 * - FieldEditor: Rich text editor
 */
export const FieldString = ({ fieldDef, fieldApi }: FieldStringProps) => {
  const value = (fieldApi.state.value as string) ?? "";

  const description =
    fieldDef.type === "uuid" ? "UUID format required" : undefined;

  return (
    <FieldWrapper
      fieldDef={fieldDef}
      fieldApi={fieldApi}
      description={description}
    >
      <Input
        {...controlProps({ fieldDef, fieldApi }, description)}
        name={fieldDef.name}
        type="text"
        value={value}
        onBlur={fieldApi.handleBlur}
        onChange={(e) =>
          fieldApi.handleChange(textValue(fieldDef, e.target.value))
        }
        placeholder={`Enter ${fieldDef.label.toLowerCase()}...`}
        maxLength={fieldDef.size}
        autoComplete="on"
      />
    </FieldWrapper>
  );
};
