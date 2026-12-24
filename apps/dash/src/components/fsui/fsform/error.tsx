import { CircleAlertIcon } from "lucide-react";
import { Fragment } from "react";

import type { StandardSchemaV1Issue } from "@tanstack/react-form";

export type FormError = Record<string, StandardSchemaV1Issue[]> | undefined;

/** The names of the fields that have an error, and what is wrong with each. */
export const invalidFields = (errors: FormError[]): Map<string, string> => {
  const fields = new Map<string, string>();
  for (const [path, issues] of errors.flatMap((e) => Object.entries(e ?? {}))) {
    // An error inside a value, such as tags[0].id, belongs to its field.
    const name = path.split(/[.[]/)[0];
    if (!fields.has(name)) fields.set(name, issues[0]?.message ?? "");
  }
  return fields;
};

export interface FormErrorsProps {
  errors: FormError[];
  getLabel?: (name: string) => string | undefined;
  /** Called when a name is chosen, to show the field. Default: focus it. */
  onSelect?: (name: string) => void;
}

export const FormErrors = ({
  errors,
  getLabel,
  onSelect = (name) => document.getElementById(name)?.focus(),
}: FormErrorsProps) => {
  const fields = Array.from(invalidFields(errors));
  if (fields.length === 0) return null;

  return (
    <div
      role="alert"
      className="border-destructive/50 bg-destructive/5 flex items-start gap-2 rounded-md border px-3 py-2 text-sm"
    >
      <CircleAlertIcon
        aria-hidden="true"
        className="text-destructive mt-0.5 size-4 shrink-0"
      />
      <p>
        {fields.length === 1
          ? "1 field needs attention: "
          : `${fields.length} fields need attention: `}
        {fields.map(([name, message], index) => (
          <Fragment key={name}>
            {index > 0 && ", "}
            <button
              type="button"
              className="cursor-pointer font-medium underline underline-offset-4"
              onClick={() => onSelect(name)}
            >
              {getLabel?.(name) || name.replaceAll("_", " ")}
            </button>
            {message && (
              <span className="text-muted-foreground"> ({message})</span>
            )}
          </Fragment>
        ))}
      </p>
    </div>
  );
};
