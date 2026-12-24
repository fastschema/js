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
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";

import type { UseFormReturnOnChangeType } from "@/components/fsui/fsform/fsform";
import type { fieldDefinitionSchema } from "fastschema";

const dbSwitchFields = [
  {
    name: "unique",
    label: "Unique",
    description:
      "Whether the field should have a unique constraint in the database.",
  },
  {
    name: "optional",
    label: "Optional",
    description: "Whether the field can be optional or must have a value",
  },
  {
    name: "sortable",
    label: "Sortable",
    description: "Whether the field can be used for sorting in queries",
  },
  {
    name: "filterable",
    label: "Filterable",
    description: "Whether the field can be used for filtering in queries",
  },
  {
    name: "db.increment",
    label: "Auto Increment",
    description: "Whether the field should auto-increment its value",
  },
] as const;

export const SchemaEditFieldDatabase = ({
  form,
}: {
  form: UseFormReturnOnChangeType<typeof fieldDefinitionSchema>;
}) => {
  return (
    <FieldSet>
      <FieldGroup>
        <FieldSet>
          <FieldLegend>Resource Settings</FieldLegend>
          <FieldDescription>
            Configure how this field behaves in the API and database
          </FieldDescription>
          <FieldGroup>
            {dbSwitchFields.map((sf) => (
              <form.Field
                key={sf.name}
                name={sf.name}
                children={(f) => {
                  const isInvalid =
                    f.state.meta.isTouched && !f.state.meta.isValid;
                  return (
                    <Field
                      orientation="horizontal"
                      data-invalid={isInvalid}
                    >
                      <FieldContent>
                        <FieldLabel htmlFor={f.name}>{sf.label}</FieldLabel>
                        <FieldDescription>{sf.description}</FieldDescription>
                      </FieldContent>
                      <Switch
                        id={f.name}
                        aria-invalid={isInvalid}
                        defaultChecked={!!f.state.value}
                        onCheckedChange={f.handleChange}
                        className="cursor-pointer"
                      />
                      {isInvalid && <FieldError errors={f.state.meta.errors} />}
                    </Field>
                  );
                }}
              />
            ))}
          </FieldGroup>
        </FieldSet>
        <FieldSeparator />
        <FieldSet>
          <FieldLegend>Database Settings</FieldLegend>
          <FieldDescription>
            Configure how this field behaves in the database.
          </FieldDescription>
          <FieldGroup>
            <form.Field
              name="default"
              children={(f) => {
                const isInvalid =
                  f.state.meta.isTouched && !f.state.meta.isValid;
                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={f.name}>Default value</FieldLabel>
                    <Input
                      id={f.name}
                      name={f.name}
                      value={f.state.value ?? ""}
                      onBlur={f.handleBlur}
                      onChange={(e) => f.handleChange(e.target.value)}
                      aria-invalid={isInvalid}
                      placeholder="(optional)"
                      autoComplete="auto"
                    />
                    {isInvalid && <FieldError errors={f.state.meta.errors} />}
                  </Field>
                );
              }}
            />
            <form.Field
              name="size"
              children={(f) => {
                const isInvalid =
                  f.state.meta.isTouched && !f.state.meta.isValid;
                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={f.name}>Size</FieldLabel>
                    <Input
                      id={f.name}
                      name={f.name}
                      type="number"
                      min={0}
                      value={f.state.value || ""}
                      onBlur={f.handleBlur}
                      onChange={(e) =>
                        // Without a size, the server uses its default. Zero
                        // means the same to it, and undefined would bring back
                        // the size the dialog was opened with.
                        f.handleChange(Number.parseInt(e.target.value, 10) || 0)
                      }
                      aria-invalid={isInvalid}
                      placeholder="255"
                      autoComplete="auto"
                    />
                    {isInvalid && <FieldError errors={f.state.meta.errors} />}
                  </Field>
                );
              }}
            />
            <form.Field
              name="db.attr"
              children={(f) => {
                const isInvalid =
                  f.state.meta.isTouched && !f.state.meta.isValid;
                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={f.name}>Attribute</FieldLabel>
                    <Input
                      id={f.name}
                      name={f.name}
                      value={f.state.value ?? ""}
                      onBlur={f.handleBlur}
                      onChange={(e) => f.handleChange(e.target.value)}
                      aria-invalid={isInvalid}
                      placeholder="UNSIGNED, ZEROFILL..."
                      autoComplete="auto"
                    />
                    {isInvalid && <FieldError errors={f.state.meta.errors} />}
                  </Field>
                );
              }}
            />
            <form.Field
              name="db.collation"
              children={(f) => {
                const isInvalid =
                  f.state.meta.isTouched && !f.state.meta.isValid;
                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={f.name}>Collation</FieldLabel>
                    <Input
                      id={f.name}
                      name={f.name}
                      value={f.state.value ?? ""}
                      onBlur={f.handleBlur}
                      onChange={(e) => f.handleChange(e.target.value)}
                      aria-invalid={isInvalid}
                      placeholder="utf8mb4_unicode_ci..."
                      autoComplete="auto"
                    />
                    {isInvalid && <FieldError errors={f.state.meta.errors} />}
                  </Field>
                );
              }}
            />
            <form.Field
              name="db.key"
              children={(f) => {
                const isInvalid =
                  f.state.meta.isTouched && !f.state.meta.isValid;
                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={f.name}>Key</FieldLabel>
                    <Input
                      id={f.name}
                      name={f.name}
                      value={f.state.value ?? ""}
                      onBlur={f.handleBlur}
                      onChange={(e) => f.handleChange(e.target.value)}
                      aria-invalid={isInvalid}
                      placeholder="PRIMARY, UNIQUE, INDEX..."
                      autoComplete="auto"
                    />
                    {isInvalid && <FieldError errors={f.state.meta.errors} />}
                  </Field>
                );
              }}
            />
          </FieldGroup>
        </FieldSet>
      </FieldGroup>
    </FieldSet>
  );
};
