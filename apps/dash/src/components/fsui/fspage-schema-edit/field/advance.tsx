import { CircleQuestionMark } from "lucide-react";
import { Fragment } from "react/jsx-runtime";

import { FieldGroup, FieldSet } from "@/components/ui/field";
import { FieldCodeInput } from "@/components/fsui/fscommon/field-code-input";

import type { UseFormReturnOnChangeType } from "@/components/fsui/fsform/fsform";
import type { fieldDefinitionSchema } from "fastschema";

const SetterGetterDocLink = ({ label }: { label: string }) => (
  <Fragment>
    {label}{" "}
    <a
      href={`https://fastschema.com/docs/framework/database/system-schema.html#customize-with-tag-fs-${label.toLowerCase()}`}
      target="_blank"
      className=""
      rel="noreferrer"
    >
      <CircleQuestionMark className="size-4" />
    </a>
  </Fragment>
);

export const SchemaEditFieldAdvance = ({
  form,
}: {
  form: UseFormReturnOnChangeType<typeof fieldDefinitionSchema>;
}) => {
  return (
    <FieldGroup>
      <FieldSet>
        <FieldGroup>
          <form.Field
            name="setter"
            children={(f) => {
              const isInvalid = f.state.meta.isTouched && !f.state.meta.isValid;
              return (
                <FieldCodeInput
                  isInvalid={isInvalid}
                  name={f.name}
                  label={<SetterGetterDocLink label="Setter" />}
                  value={f.state.value}
                  onChange={f.handleChange}
                  onBlur={f.handleBlur}
                />
              );
            }}
          />
          <form.Field
            name="getter"
            children={(f) => {
              const isInvalid = f.state.meta.isTouched && !f.state.meta.isValid;
              return (
                <FieldCodeInput
                  isInvalid={isInvalid}
                  name={f.name}
                  label={<SetterGetterDocLink label="Getter" />}
                  value={f.state.value}
                  onChange={f.handleChange}
                  onBlur={f.handleBlur}
                />
              );
            }}
          />
        </FieldGroup>
      </FieldSet>
    </FieldGroup>
  );
};
