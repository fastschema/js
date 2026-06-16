import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";

import type { BaseFieldProps } from "../types";
import type { ReactNode } from "react";

export interface FieldWrapperProps extends BaseFieldProps {
  children: ReactNode;
  hideLabel?: boolean;
  description?: string;
  extraLabel?: ReactNode;
}

export const FieldWrapper = ({
  fieldDef,
  fieldApi,
  children,
  hideLabel: hideLabelProp = false,
  extraLabel,
  description,
  rendererOptions,
}: FieldWrapperProps) => {
  const isInvalid =
    fieldApi.state.meta.isTouched && !fieldApi.state.meta.isValid;
  const isRequired = !fieldDef.optional;
  const hideLabel =
    hideLabelProp || (rendererOptions?.hide_form_label as boolean | undefined);

  return (
    <Field data-invalid={isInvalid}>
      {!hideLabel && (
        <FieldLabel
          htmlFor={fieldDef.name}
          className="items-center gap-1"
        >
          {fieldDef.label}
          {isRequired && <span className="text-destructive">*</span>}
          {extraLabel}
        </FieldLabel>
      )}
      {children}
      {description && <FieldDescription>{description}</FieldDescription>}
      {isInvalid && <FieldError errors={fieldApi.state.meta.errors} />}
    </Field>
  );
};
