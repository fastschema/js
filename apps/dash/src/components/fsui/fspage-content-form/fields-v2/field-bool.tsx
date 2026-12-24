import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

import { buttonControlProps, errorId } from "./control-props";
import { FieldWrapper } from "./field-wrapper";

import type { BaseFieldProps } from "../types";

export type FieldBoolProps = BaseFieldProps;

type InlineLabelType = "none" | "left" | "right" | "boxed";

/**
 * Switch with inline label variants
 */
const SwitchVariant = ({
  fieldDef,
  fieldApi,
  inlineLabel,
  className,
}: FieldBoolProps & { inlineLabel: InlineLabelType }) => {
  const value = (fieldApi.state.value as boolean) ?? false;
  const isInvalid =
    fieldApi.state.meta.isTouched && !fieldApi.state.meta.isValid;
  const control = buttonControlProps({ fieldDef, fieldApi });

  // Left label
  if (inlineLabel === "left") {
    return (
      <Field
        className={className}
        data-invalid={isInvalid}
      >
        <div className="flex items-center space-x-2">
          <Label htmlFor={fieldDef.name}>{fieldDef.label}</Label>
          <Switch
            {...control}
            name={fieldDef.name}
            checked={value}
            onCheckedChange={(checked) => fieldApi.handleChange(checked)}
            onBlur={fieldApi.handleBlur}
          />
        </div>
        {isInvalid && (
          <FieldError
            id={errorId(fieldDef.name)}
            errors={fieldApi.state.meta.errors}
          />
        )}
      </Field>
    );
  }

  // Right label
  if (inlineLabel === "right") {
    return (
      <Field
        className={className}
        data-invalid={isInvalid}
      >
        <div className="flex items-center space-x-2">
          <Switch
            {...control}
            name={fieldDef.name}
            checked={value}
            onCheckedChange={(checked) => fieldApi.handleChange(checked)}
            onBlur={fieldApi.handleBlur}
          />
          <Label htmlFor={fieldDef.name}>{fieldDef.label}</Label>
        </div>
        {isInvalid && (
          <FieldError
            id={errorId(fieldDef.name)}
            errors={fieldApi.state.meta.errors}
          />
        )}
      </Field>
    );
  }

  // Boxed
  if (inlineLabel === "boxed") {
    return (
      <Field
        className={className}
        data-invalid={isInvalid}
      >
        <div className="flex flex-row items-center justify-between rounded-lg border px-3 shadow-sm">
          <Switch
            aria-label={fieldDef.label}
            {...control}
            name={fieldDef.name}
            checked={value}
            onCheckedChange={(checked) => fieldApi.handleChange(checked)}
            onBlur={fieldApi.handleBlur}
          />
        </div>
        {isInvalid && (
          <FieldError
            id={errorId(fieldDef.name)}
            errors={fieldApi.state.meta.errors}
          />
        )}
      </Field>
    );
  }

  // None - just switch, wrapper handles label
  return (
    <FieldWrapper
      fieldDef={fieldDef}
      fieldApi={fieldApi}
    >
      <Switch
        {...control}
        name={fieldDef.name}
        checked={value}
        onCheckedChange={(checked) => fieldApi.handleChange(checked)}
        onBlur={fieldApi.handleBlur}
      />
    </FieldWrapper>
  );
};

/**
 * Default checkbox variant
 */
const CheckboxVariant = ({ fieldDef, fieldApi, className }: FieldBoolProps) => {
  const isInvalid =
    fieldApi.state.meta.isTouched && !fieldApi.state.meta.isValid;
  const control = buttonControlProps({ fieldDef, fieldApi });
  const value = (fieldApi.state.value as boolean) ?? false;

  return (
    <Field
      className={className}
      data-invalid={isInvalid}
      orientation="horizontal"
    >
      <Checkbox
        {...control}
        checked={value}
        onCheckedChange={(checked) => fieldApi.handleChange(checked === true)}
        onBlur={fieldApi.handleBlur}
      />
      <FieldLabel
        htmlFor={fieldDef.name}
        className="cursor-pointer"
      >
        {fieldDef.label}
      </FieldLabel>
      {isInvalid && (
        <FieldError
          id={errorId(fieldDef.name)}
          errors={fieldApi.state.meta.errors}
        />
      )}
    </Field>
  );
};

/**
 * FieldBool - Boolean field with switch variants
 *
 * Variants (via renderer.class or renderer.settings.inline_label):
 * - checkbox (default): Checkbox with label
 * - switch: Basic switch
 * - switch with inline_label: left, right, or boxed
 */
export const FieldBool = ({
  fieldDef,
  fieldApi,
  renderer,
  rendererOptions,
  className,
}: FieldBoolProps) => {
  const inlineLabel = rendererOptions?.inline_label as
    | InlineLabelType
    | undefined;

  // Switch variants
  if (renderer === "switch") {
    return (
      <SwitchVariant
        fieldDef={fieldDef}
        fieldApi={fieldApi}
        inlineLabel={inlineLabel ?? "none"}
        className={className}
      />
    );
  }

  // Check for switch_* renderer classes (legacy compatibility)
  if (renderer === "switch_left") {
    return (
      <SwitchVariant
        fieldDef={fieldDef}
        fieldApi={fieldApi}
        inlineLabel="left"
        className={className}
      />
    );
  }
  if (renderer === "switch_right") {
    return (
      <SwitchVariant
        fieldDef={fieldDef}
        fieldApi={fieldApi}
        inlineLabel="right"
        className={className}
      />
    );
  }
  if (renderer === "switch_boxed") {
    return (
      <SwitchVariant
        fieldDef={fieldDef}
        fieldApi={fieldApi}
        inlineLabel="boxed"
        className={className}
      />
    );
  }

  // Default: Checkbox
  return (
    <CheckboxVariant
      fieldDef={fieldDef}
      fieldApi={fieldApi}
      className={className}
    />
  );
};
