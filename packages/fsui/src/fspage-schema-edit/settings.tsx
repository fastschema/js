// import { Button } from "@/components/ui/button";
import { primaryFieldTypes, type FieldDefinition } from "fastschema";

import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldDescription,
  // FieldDescription,
  // FieldLegend,
  // FieldSeparator,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { useSchemaEditForm } from "./context";
import { labelAutoPickedStore } from "./store";

// Radix Select forbids an empty-string item value, so a sentinel represents the
// cleared state and is mapped back to "" when written to the form.
const NONE_VALUE = "__none__";

const schemaSpecificFields = [
  {
    name: "primary_field",
    label: "Primary Field",
    noneLabel: "None (default: id)",
    description:
      "The primary field is used as the main identifier for records in this schema, defaulting to 'id' if not set.",
    filter: (fields: FieldDefinition[]) =>
      fields.filter((f) =>
        (primaryFieldTypes as readonly string[]).includes(f.type),
      ),
  },
  {
    name: "label_field",
    label: "Label Field",
    noneLabel: "None",
    description:
      "The label field is used for display purposes in the UI, such as in dropdowns and lists.",
    filter: (fields: FieldDefinition[]) =>
      fields.filter((f) => !["relation"].includes(f.type)),
  },
] as const;

export const SchemaEditSettings = () => {
  const form = useSchemaEditForm();
  const fields = form.getFieldValue("fields");
  return (
    <FieldGroup>
      <FieldSet>
        <FieldLegend>General Schema Settings</FieldLegend>
        <FieldDescription>
          Configure general settings for the schema.
        </FieldDescription>
        <FieldGroup>
          <form.Field
            name="name"
            children={(field) => {
              const isInvalid =
                field.state.meta.isTouched && !field.state.meta.isValid;
              return (
                <Field data-invalid={isInvalid}>
                  <FieldLabel htmlFor={field.name}>Name</FieldLabel>
                  <Input
                    id={field.name}
                    name={field.name}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    aria-invalid={isInvalid}
                    placeholder="blog, category, product..."
                    autoComplete="auto"
                  />
                  {isInvalid && <FieldError errors={field.state.meta.errors} />}
                </Field>
              );
            }}
          />
          <form.Field
            name="namespace"
            children={(field) => {
              const isInvalid =
                field.state.meta.isTouched && !field.state.meta.isValid;
              return (
                <Field data-invalid={isInvalid}>
                  <FieldLabel htmlFor={field.name}>Namespace</FieldLabel>
                  <Input
                    id={field.name}
                    name={field.name}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    aria-invalid={isInvalid}
                    placeholder="blogs, categories, products..."
                    autoComplete="auto"
                  />
                  {isInvalid && <FieldError errors={field.state.meta.errors} />}
                </Field>
              );
            }}
          />
          {schemaSpecificFields.map((schemaField) => {
            return (
              <form.Field
                key={schemaField.name}
                name={schemaField.name}
                children={(field) => {
                  const isInvalid =
                    field.state.meta.isTouched && !field.state.meta.isValid;

                  return (
                    <Field>
                      <FieldLabel htmlFor={field.name}>
                        {schemaField.label}
                      </FieldLabel>
                      <Select
                        name={field.name}
                        value={field.state.value || NONE_VALUE}
                        onValueChange={(value) => {
                          const next = value === NONE_VALUE ? "" : value;
                          field.handleChange(next);
                          // A manual label choice locks out auto-pick.
                          if (schemaField.name === "label_field") {
                            labelAutoPickedStore.setState(false);
                          }
                        }}
                        aria-invalid={isInvalid}
                      >
                        <SelectTrigger
                          id={field.name}
                          className="cursor-pointer"
                        >
                          <SelectValue
                            placeholder={`Select ${schemaField.label}`}
                          />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem
                            value={NONE_VALUE}
                            className="cursor-pointer"
                          >
                            {schemaField.noneLabel}
                          </SelectItem>
                          {schemaField.filter(fields).map((f) => (
                            <SelectItem
                              key={f.name}
                              value={f.name}
                              className="cursor-pointer"
                            >
                              {f.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>
                  );
                }}
              />
            );
          })}

          <form.Field
            name="disable_timestamp"
            children={(field) => {
              const isInvalid =
                field.state.meta.isTouched && !field.state.meta.isValid;
              return (
                <Field
                  orientation="horizontal"
                  data-invalid={isInvalid}
                >
                  <Checkbox
                    id={field.name}
                    name={field.name}
                    aria-invalid={isInvalid}
                    checked={field.state.value}
                    defaultChecked={field.state.value}
                    onCheckedChange={(checked) =>
                      field.handleChange(checked === true)
                    }
                  />
                  <FieldLabel
                    htmlFor={field.name}
                    className="cursor-pointer font-normal"
                  >
                    Disable Timestamps
                  </FieldLabel>
                </Field>
              );
            }}
          />
        </FieldGroup>
      </FieldSet>
      {/* <FieldSeparator />
      <Field orientation="horizontal">
        <Button type="button">OK</Button>
      </Field> */}
    </FieldGroup>
  );
};
