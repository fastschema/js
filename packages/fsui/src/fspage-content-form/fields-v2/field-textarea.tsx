import { Textarea } from "@/components/ui/textarea";

import { controlProps } from "./control-props";
import { FieldWrapper } from "./field-wrapper";
import { textValue } from "./text-value";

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
  const value = (fieldApi.state.value as string) ?? "";
  const rows = (rendererOptions?.rows as number | undefined) ?? 4;

  return (
    <FieldWrapper
      fieldDef={fieldDef}
      fieldApi={fieldApi}
    >
      <Textarea
        {...controlProps({ fieldDef, fieldApi })}
        name={fieldDef.name}
        value={value}
        onBlur={fieldApi.handleBlur}
        onChange={(e) =>
          fieldApi.handleChange(textValue(fieldDef, e.target.value))
        }
        placeholder={`Enter ${fieldDef.label.toLowerCase()}...`}
        rows={rows}
      />
    </FieldWrapper>
  );
};
