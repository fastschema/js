import { useStore } from "@tanstack/react-form";

import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import { FieldTypeEnumSettings } from "./field-type-enum-settings";
import { FieldTypeFileSettings } from "./field-type-file-settings";
import { FieldTypeRelationSettings } from "./field-type-relation-settings";
import { RelationOptions } from "./field-type-relation-settings/relation-options";
import { FieldTypeSelector } from "./field-type-selector";

import type { UseFormReturnOnChangeType } from "@/components/fsui/fsform/fsform";
import type { fieldDefinitionSchema } from "fastschema";

export const SchemaEditFieldGeneral = ({
  form,
}: {
  form: UseFormReturnOnChangeType<typeof fieldDefinitionSchema>;
}) => {
  const fieldType = useStore(form.store, (s) => s.values.type);
  return (
    <FieldSet>
      <FieldGroup>
        <FieldSet>
          <FieldLegend>General Information</FieldLegend>
          <FieldDescription>
            Configure the basic information for this field, including its type,
            name, label...
          </FieldDescription>
          <FieldGroup>
            <form.Field
              name="server_name"
              children={(f) => {
                const isInvalid =
                  f.state.meta.isTouched && !f.state.meta.isValid;
                return (
                  <Field
                    data-invalid={isInvalid}
                    className="hidden"
                  >
                    <Input
                      id={f.name}
                      name={f.name}
                      value={f.state.value}
                      onBlur={f.handleBlur}
                      onChange={(e) => f.handleChange(e.target.value)}
                      aria-invalid={isInvalid}
                      type="hidden"
                    />
                    {isInvalid && <FieldError errors={f.state.meta.errors} />}
                  </Field>
                );
              }}
            />

            <form.Field
              name="type"
              children={(f) => {
                const isInvalid =
                  f.state.meta.isTouched && !f.state.meta.isValid;
                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={f.name}>Type</FieldLabel>
                    <FieldTypeSelector
                      id={f.name}
                      currentValue={f.state.value}
                      onChange={f.handleChange}
                    />
                    {isInvalid && <FieldError errors={f.state.meta.errors} />}
                  </Field>
                );
              }}
            />

            {fieldType === "relation" && (
              <FieldTypeRelationSettings form={form} />
            )}

            <form.Field
              name="name"
              children={(f) => {
                const isInvalid =
                  f.state.meta.isTouched && !f.state.meta.isValid;
                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={f.name}>Name</FieldLabel>
                    <Input
                      id={f.name}
                      name={f.name}
                      value={f.state.value}
                      onBlur={f.handleBlur}
                      onChange={(e) => f.handleChange(e.target.value)}
                      aria-invalid={isInvalid}
                      placeholder="name, address, age..."
                      autoComplete="auto"
                    />
                    {isInvalid && <FieldError errors={f.state.meta.errors} />}
                  </Field>
                );
              }}
            />
            <form.Field
              name="label"
              children={(f) => {
                const isInvalid =
                  f.state.meta.isTouched && !f.state.meta.isValid;
                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={f.name}>Label</FieldLabel>
                    <Input
                      id={f.name}
                      name={f.name}
                      value={f.state.value}
                      onBlur={f.handleBlur}
                      onChange={(e) => f.handleChange(e.target.value)}
                      aria-invalid={isInvalid}
                      placeholder="Name, Address, Age..."
                      autoComplete="auto"
                    />
                    {isInvalid && <FieldError errors={f.state.meta.errors} />}
                  </Field>
                );
              }}
            />
          </FieldGroup>
        </FieldSet>
        {fieldType === "enum" && <FieldTypeEnumSettings form={form} />}
        {fieldType === "file" && <FieldTypeFileSettings form={form} />}
        {fieldType === "relation" && <RelationOptions form={form} />}
      </FieldGroup>
    </FieldSet>
  );
};
