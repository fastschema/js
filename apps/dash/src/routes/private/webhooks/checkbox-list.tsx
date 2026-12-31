import { useId } from "react";

import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";

export const CheckboxList = ({
  label,
  options,
  selected,
  onChange,
  error,
}: {
  label: string;
  options: { value: string; label: string; disabled?: boolean }[];
  selected: string[];
  onChange: (selected: string[], changed: string) => void;
  error?: string;
}) => {
  const id = useId();

  return (
    <Field
      data-invalid={!!error}
      aria-labelledby={id}
    >
      <FieldLabel
        id={id}
        asChild
      >
        <span>{label}</span>
      </FieldLabel>
      <div className="max-h-48 overflow-y-auto rounded-md border p-1">
        {options.map(({ value, label: text, disabled }) => (
          <label
            key={value}
            className="hover:bg-muted flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm has-disabled:cursor-default has-disabled:opacity-60"
          >
            <Checkbox
              checked={selected.includes(value)}
              disabled={disabled}
              onCheckedChange={(checked) =>
                onChange(
                  checked === true
                    ? [...selected, value]
                    : selected.filter((other) => other !== value),
                  value,
                )
              }
              aria-invalid={!!error}
            />
            <span className="min-w-0 truncate">{text}</span>
          </label>
        ))}
      </div>
      <FieldError>{error}</FieldError>
    </Field>
  );
};
