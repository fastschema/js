import { CircleAlert } from "lucide-react";

import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";

import { descriptionId, errorId, labelId } from "./control-props";

import type { BaseFieldProps } from "../types";
import type { ReactNode } from "react";

export interface FieldWrapperProps extends BaseFieldProps {
  children: ReactNode;
  hideLabel?: boolean;
  description?: string;
  extraLabel?: ReactNode;
}

// Validators may report either a plain string or a `{ message }` issue object.
const errorMessages = (
  errors: ({ message?: string } | string | undefined)[] | undefined,
): string[] => {
  const messages = (errors ?? []).flatMap((error) => {
    const message = typeof error === "string" ? error : error?.message;
    return message ? [message] : [];
  });
  return Array.from(new Set(messages));
};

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
  const messages = isInvalid ? errorMessages(fieldApi.state.meta.errors) : [];

  return (
    <Field data-invalid={isInvalid}>
      {!hideLabel && (
        <FieldLabel
          id={labelId(fieldDef.name)}
          htmlFor={fieldDef.name}
          className="items-center gap-1"
        >
          {fieldDef.label}
          {isRequired && (
            <span
              aria-hidden="true"
              className="text-destructive"
            >
              *
            </span>
          )}
          {extraLabel}
        </FieldLabel>
      )}
      {children}
      {description && (
        <FieldDescription id={descriptionId(fieldDef.name)}>
          {description}
        </FieldDescription>
      )}
      {messages.length > 0 && (
        <FieldError
          id={errorId(fieldDef.name)}
          className="flex items-start gap-1.5"
        >
          <CircleAlert
            aria-hidden="true"
            className="mt-0.5 size-3.5 shrink-0"
          />
          <span>{messages.join(". ")}</span>
        </FieldError>
      )}
    </Field>
  );
};
