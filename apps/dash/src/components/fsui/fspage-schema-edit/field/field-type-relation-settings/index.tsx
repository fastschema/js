import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";

import { RelationFieldInput } from "./relation-field-input";
import { RelationSchemaSelector } from "./relation-schema-selector";
import { RelationTypeSelector } from "./relation-type-selector";

import type { UseFormReturnOnChangeType } from "@/components/fsui/fsform/fsform";
import type { fieldDefinitionSchema } from "fastschema";

/** The settings every relation needs. The other ones are in RelationOptions. */
export const FieldTypeRelationSettings = ({
  form,
}: {
  form: UseFormReturnOnChangeType<typeof fieldDefinitionSchema>;
}) => {
  return (
    <FieldGroup>
      <form.Field
        name="relation.schema"
        children={(f) => {
          const isInvalid = f.state.meta.isTouched && !f.state.meta.isValid;
          return (
            <Field data-invalid={isInvalid}>
              <FieldLabel htmlFor={f.name}>Relation schema</FieldLabel>
              <RelationSchemaSelector
                id={f.name}
                currentValue={f.state.value}
                onChange={f.handleChange}
              />
              {isInvalid && <FieldError errors={f.state.meta.errors} />}
            </Field>
          );
        }}
      />
      <RelationTypeSelector form={form} />
      <RelationFieldInput form={form} />
    </FieldGroup>
  );
};
