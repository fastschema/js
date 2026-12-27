import { useStore } from "@tanstack/react-form";
import { isNumberRuleType, isTextRuleType } from "fastschema";
import { Fragment } from "react";

import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";

import type { UseFormReturnOnChangeType } from "@/components/fsui/fsform/fsform";
import type { fieldDefinitionSchema } from "fastschema";

interface RuleInputProps {
  form: UseFormReturnOnChangeType<typeof fieldDefinitionSchema>;
  rule: "min_length" | "max_length" | "min" | "max" | "pattern" | "message";
  label: string;
  description?: string;
  placeholder?: string;
}

const RuleInput = ({
  form,
  rule,
  label,
  description,
  placeholder = "(optional)",
}: RuleInputProps) => {
  const isNumber = rule !== "pattern" && rule !== "message";
  return (
    <form.Field
      name={`validation.${rule}`}
      children={(f) => {
        const isInvalid = f.state.meta.isTouched && !f.state.meta.isValid;
        const describedBy = [
          description && `${f.name}-description`,
          isInvalid && `${f.name}-error`,
        ].filter(Boolean);
        return (
          <Field data-invalid={isInvalid}>
            <FieldLabel htmlFor={f.name}>{label}</FieldLabel>
            <Input
              id={f.name}
              name={f.name}
              type={isNumber ? "number" : "text"}
              step={isNumber ? "any" : undefined}
              value={f.state.value ?? ""}
              onBlur={f.handleBlur}
              onChange={({ target: { value } }) => {
                // Not undefined: that would bring back the value the dialog was
                // opened with.
                if (value === "") f.handleChange(null);
                else f.handleChange(isNumber ? Number(value) : value);
              }}
              aria-invalid={isInvalid}
              aria-describedby={describedBy.join(" ") || undefined}
              placeholder={placeholder}
              autoComplete="off"
              spellCheck={rule === "message"}
            />
            {description && (
              <FieldDescription id={`${f.name}-description`}>
                {description}
              </FieldDescription>
            )}
            {isInvalid && (
              <FieldError
                id={`${f.name}-error`}
                errors={f.state.meta.errors}
              />
            )}
          </Field>
        );
      }}
    />
  );
};

const TextRules = ({
  form,
  lengthNote,
}: Pick<RuleInputProps, "form"> & { lengthNote: string }) => (
  <Fragment>
    <form.Field
      name="validation.not_empty"
      children={(f) => (
        <Field orientation="horizontal">
          <FieldContent>
            <FieldLabel htmlFor={f.name}>Not empty</FieldLabel>
            <FieldDescription>
              Refuse a text that is empty or has only white space
            </FieldDescription>
          </FieldContent>
          <Switch
            id={f.name}
            checked={!!f.state.value}
            onCheckedChange={f.handleChange}
            className="cursor-pointer"
          />
        </Field>
      )}
    />
    <RuleInput
      form={form}
      rule="min_length"
      label="Minimum length"
      description={lengthNote}
    />
    <RuleInput
      form={form}
      rule="max_length"
      label="Maximum length"
      description={lengthNote}
    />
    <RuleInput
      form={form}
      rule="pattern"
      label="Pattern"
      description="A regular expression (RE2) that has to be found in the text. Start it with ^ and end it with $ to check the whole text."
      placeholder="^[a-z0-9-]+$"
    />
    <RuleInput
      form={form}
      rule="message"
      label="Message for the pattern"
      description="Shown when the text does not fit the pattern"
      placeholder="Use small letters, numbers and hyphens"
    />
  </Fragment>
);

export const SchemaEditFieldValidation = ({
  form,
}: Pick<RuleInputProps, "form">) => {
  const type = useStore(form.store, (s) => s.values.type);
  const isText = isTextRuleType(type);
  const isNumber = isNumberRuleType(type);

  return (
    <FieldSet>
      <FieldLegend>Validation Rules</FieldLegend>
      <FieldDescription>
        {isText || isNumber
          ? "Checked when a value is saved. Records that already exist stay as they are. An optional field can still have no value."
          : `There are no rules for fields of the type "${type}", only for texts and numbers.`}
      </FieldDescription>
      <FieldGroup>
        {isText && (
          <TextRules
            form={form}
            lengthNote={
              type === "text"
                ? "In characters. The rich text editor saves HTML, and its tags count too."
                : "In characters"
            }
          />
        )}
        {isNumber && (
          <Fragment>
            <RuleInput
              form={form}
              rule="min"
              label="Minimum"
            />
            <RuleInput
              form={form}
              rule="max"
              label="Maximum"
            />
          </Fragment>
        )}
      </FieldGroup>
    </FieldSet>
  );
};
