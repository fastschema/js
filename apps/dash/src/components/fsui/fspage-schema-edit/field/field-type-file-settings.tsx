import { Fragment } from "react/jsx-runtime";

import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
} from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";

import type { UseFormReturnOnChangeType } from "@/components/fsui/fsform/fsform";
import type { fieldDefinitionSchema } from "fastschema";

export const FieldTypeFileSettings = ({
  form,
}: {
  form: UseFormReturnOnChangeType<typeof fieldDefinitionSchema>;
}) => {
  return (
    <Fragment>
      <FieldSeparator />
      <FieldSet>
        <FieldLegend>File Field Settings</FieldLegend>
        <FieldDescription>
          Configure settings specific to file fields.
        </FieldDescription>
        <FieldGroup>
          <form.Field
            name="multiple"
            children={(f) => {
              const isInvalid = f.state.meta.isTouched && !f.state.meta.isValid;
              return (
                <Field
                  orientation="horizontal"
                  data-invalid={isInvalid}
                >
                  <FieldContent>
                    <FieldLabel htmlFor={f.name}>Multiple</FieldLabel>
                    <FieldDescription>
                      Allow multiple files to be uploaded for this field.
                    </FieldDescription>
                  </FieldContent>
                  <Switch
                    id={f.name}
                    aria-invalid={isInvalid}
                    defaultChecked={f.state.value}
                    onCheckedChange={f.handleChange}
                    className="cursor-pointer"
                  />
                  {isInvalid && <FieldError errors={f.state.meta.errors} />}
                </Field>
              );
            }}
          />
        </FieldGroup>
      </FieldSet>
    </Fragment>
  );
};
