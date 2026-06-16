import { Textarea } from "@/components/ui/textarea";

import { FieldWrapper } from "./field-wrapper";

import type { BaseFieldProps, RendererOptions } from "../types";

export interface FieldTextareaProps extends BaseFieldProps {
  rendererOptions?: RendererOptions & { rows?: number };
}

/**
 * FieldTextarea - Multi-line textarea field
 */
export const FieldTextarea = ({
  fieldDef,
  fieldApi,
  rendererOptions,
}: FieldTextareaProps) => {
  const isInvalid =
    fieldApi.state.meta.isTouched && !fieldApi.state.meta.isValid;
  const value = (fieldApi.state.value as string) ?? "";
  const rows = (rendererOptions?.rows as number | undefined) ?? 4;

  return (
    <FieldWrapper
      fieldDef={fieldDef}
      fieldApi={fieldApi}
    >
      <Textarea
        id={fieldDef.name}
        name={fieldDef.name}
        value={value}
        onBlur={fieldApi.handleBlur}
        onChange={(e) => fieldApi.handleChange(e.target.value)}
        aria-invalid={isInvalid}
        placeholder={`Enter ${fieldDef.label.toLowerCase()}...`}
        rows={rows}
      />
    </FieldWrapper>
  );
};
