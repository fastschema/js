import { SCHEMA_NAME_REGEX } from "fastschema";
import { Check, Pencil, X } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { useSavedDefinition, useSchemaEditForm } from "./context";

const validateName = (value: string) =>
  SCHEMA_NAME_REGEX.test(value)
    ? null
    : "Use letters, numbers, spaces, hyphens or underscores; must not start with a space or hyphen.";

/**
 * GitHub-style in-place editor for a schema identifier. The pencil turns the
 * value into an input with a fixed-size, left-labelled box, so view and edit
 * share the same height and nothing reflows (no popover, no flicker).
 *
 * - variant "title": large heading (schema name), borderless in view.
 * - variant "chip":  compact chip (namespace), bordered in both states.
 */
export const InlineFieldEditor = ({
  fieldName,
  prefix,
  ariaLabel,
  placeholder,
  emptyText,
  variant,
}: {
  fieldName: "name" | "namespace";
  prefix: string;
  ariaLabel: string;
  placeholder?: string;
  emptyText: string;
  variant: "title" | "chip";
}) => {
  const form = useSchemaEditForm();
  const isNew = !useSavedDefinition().name;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);

  const isChip = variant === "chip";
  const heightClass = isChip ? "h-8" : "h-9";
  const textClass = isChip ? "text-sm" : "text-xl font-semibold tracking-tight";

  return (
    <form.Field
      name={fieldName}
      children={(field) => {
        const value = field.state.value || "";
        const start = () => {
          setDraft(value);
          setError(null);
          setEditing(true);
        };
        const cancel = () => {
          setEditing(false);
          setError(null);
        };
        const save = () => {
          const err = validateName(draft);
          if (err) {
            setError(err);
            return;
          }
          setEditing(false);
          if (draft === value) return;
          field.handleChange(draft);
          // The namespace names the table, so it follows only while the schema
          // is new and nobody has chosen another one.
          if (
            fieldName === "name" &&
            isNew &&
            [undefined, "", value].includes(form.getFieldValue("namespace"))
          ) {
            form.setFieldValue("namespace", draft);
          }
        };

        if (!editing) {
          return (
            <div
              className={cn(
                "flex min-w-0 items-center gap-1",
                heightClass,
                isChip && "bg-card rounded-md border px-2.5 shadow-xs",
              )}
            >
              <span className="text-muted-foreground shrink-0 text-sm">
                {prefix}
              </span>
              <span
                className={cn(
                  "truncate",
                  textClass,
                  !value && "text-muted-foreground",
                )}
              >
                {value || emptyText}
              </span>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-6 shrink-0 cursor-pointer"
                aria-label={`Edit ${ariaLabel}`}
                onClick={start}
              >
                <Pencil className="size-3" />
              </Button>
            </div>
          );
        }

        return (
          <div
            className={cn(
              "flex min-w-0 items-center gap-1",
              heightClass,
              !isChip && "flex-1",
            )}
          >
            <div
              className={cn(
                "focus-within:border-ring focus-within:ring-ring/40 flex min-w-0 items-center gap-1 rounded-md border px-2 focus-within:ring-[2px]",
                heightClass,
                isChip ? "bg-card shadow-xs" : "max-w-md flex-1",
                error && "border-destructive",
              )}
            >
              <span className="text-muted-foreground shrink-0 text-sm">
                {prefix}
              </span>
              <input
                autoFocus
                value={draft}
                aria-label={ariaLabel}
                aria-invalid={Boolean(error)}
                placeholder={placeholder}
                className={cn(
                  "min-w-0 flex-1 bg-transparent outline-none",
                  // An input is 20 letters wide by itself, too much for a phone.
                  isChip ? "w-32" : "w-0",
                  textClass,
                )}
                onFocus={(e) => e.target.select()}
                onChange={(e) => {
                  setDraft(e.target.value);
                  if (error) setError(validateName(e.target.value));
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    save();
                  } else if (e.key === "Escape") {
                    e.preventDefault();
                    cancel();
                  }
                }}
              />
            </div>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="size-7 shrink-0 cursor-pointer"
              aria-label={`Save ${ariaLabel}`}
              onClick={save}
            >
              <Check className="size-4" />
            </Button>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="size-7 shrink-0 cursor-pointer"
              aria-label={`Cancel editing ${ariaLabel}`}
              onClick={cancel}
            >
              <X className="size-4" />
            </Button>
          </div>
        );
      }}
    />
  );
};
