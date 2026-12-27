import { invalidFields, type FormError } from "../fsform/error";

/**
 * A rejected submit leaves the offending control focused, so the user lands on the
 * message rather than hunting for it. Every control has its field as id.
 */
export const focusInvalid = (form: HTMLFormElement, errors: FormError[]) => {
  const fields = invalidFields(errors);
  Array.from(form.querySelectorAll<HTMLElement>("[id]"))
    .find((element) => fields.has(element.id))
    ?.focus();
};
