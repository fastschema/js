import type { BaseFieldProps } from "../types";

export const labelId = (name: string) => `${name}-label`;
export const descriptionId = (name: string) => `${name}-description`;
export const errorId = (name: string) => `${name}-error`;

/** Relations and files of an existing record do not wait for Update. */
export const SAVED_AT_ONCE = "Changes to this field are saved at once.";

/**
 * The attributes that tie the control of a field to its label, its help text and
 * its error. The form also uses the id to focus a field that needs attention.
 */
export const controlProps = (
  { fieldDef, fieldApi }: BaseFieldProps,
  description?: string,
) => {
  const { isTouched, isValid } = fieldApi.state.meta;
  const isInvalid = isTouched && !isValid;
  const describedBy = [
    description && descriptionId(fieldDef.name),
    isInvalid && errorId(fieldDef.name),
  ].filter(Boolean);

  return {
    id: fieldDef.name,
    "aria-invalid": isInvalid,
    "aria-required": !fieldDef.optional || undefined,
    "aria-describedby": describedBy.join(" ") || undefined,
  };
};

/**
 * For a control that is a button, a checkbox or a switch. Buttons do not allow
 * aria-required, and a box may stay empty, also when its field is required.
 */
export const buttonControlProps = (
  field: BaseFieldProps,
  description?: string,
) => {
  const { "aria-required": _, ...props } = controlProps(field, description);
  return props;
};
