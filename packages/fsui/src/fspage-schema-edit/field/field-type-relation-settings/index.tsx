import {
  REFERENCE_OPTIONS,
  RELATION_TYPE_M2M,
  type fieldDefinitionSchema,
} from "fastschema";
import { Info } from "lucide-react";
import { Fragment } from "react";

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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import { RelationFieldInput } from "./relation-field-input";
import { RelationSchemaSelector } from "./relation-schema-selector";
import { RelationTypeSelector } from "./relation-type-selector";

import type { UseFormReturnOnChangeType } from "@/components/fsui/fsform/fsform";

export const FieldTypeRelationSettings = ({
  form,
}: {
  form: UseFormReturnOnChangeType<typeof fieldDefinitionSchema>;
}) => {
  return (
    <Fragment>
      <FieldSeparator />
      <FieldSet>
        <FieldLegend>Relation Field Settings</FieldLegend>
        <FieldDescription>
          Configure settings specific to relation fields.
        </FieldDescription>
        <FieldGroup>
          <RelationTypeSelector form={form} />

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

          <RelationFieldInput form={form} />

          <form.Field
            name="relation.optional"
            children={(f) => {
              const isInvalid = f.state.meta.isTouched && !f.state.meta.isValid;
              return (
                <Field
                  orientation="horizontal"
                  data-invalid={isInvalid}
                >
                  <FieldContent>
                    <FieldLabel htmlFor={f.name}>Optional</FieldLabel>
                    <FieldDescription>
                      Enable this to allow null values in this relation field.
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
      <FieldSeparator />
      <form.Subscribe
        selector={(s) => s.values.relation}
        children={(relation) => (
          <FieldSet>
            <FieldGroup>
              <form.Field
                name="relation.source_column"
                children={(f) => {
                  const isInvalid =
                    f.state.meta.isTouched && !f.state.meta.isValid;
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel htmlFor={f.name}>
                        Source schema FK column
                        <Tooltip>
                          <TooltipTrigger>
                            <Info className="size-4" />
                          </TooltipTrigger>
                          <TooltipContent>
                            <p className="mb-1 font-semibold">
                              Source schema FK column
                            </p>
                            <p className="mb-2">
                              The foreign key column name from/for the
                              source/current schema.
                            </p>
                            <p className="text-muted-foreground mb-1">
                              <span className="font-medium">O2O/O2M:</span>
                              <br />
                              The foreign key column name in this schema&apos;s
                              table that references the target schema.
                              <br />
                              Example: Post table with &quot;category_id&quot;
                              referencing Category.
                              <br />
                              Leave empty to use the system generated name.
                            </p>
                            <p className="text-muted-foreground">
                              <span className="font-medium">M2M:</span>
                              <br />
                              Leave empty - FK columns are auto-generated in the
                              junction table.
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </FieldLabel>

                      <Input
                        id={f.name}
                        name={f.name}
                        value={f.state.value ?? ""}
                        onBlur={f.handleBlur}
                        onChange={(e) => f.handleChange(e.target.value)}
                        aria-invalid={isInvalid}
                        placeholder="category_id, user_id, role_id..."
                        autoComplete="auto"
                        disabled={
                          relation?.type === RELATION_TYPE_M2M ||
                          relation?.owner
                        }
                      />
                      {isInvalid && <FieldError errors={f.state.meta.errors} />}
                    </Field>
                  );
                }}
              />

              <form.Field
                name="relation.target_column"
                children={(f) => {
                  const isInvalid =
                    f.state.meta.isTouched && !f.state.meta.isValid;
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel htmlFor={f.name}>
                        Target schema FK column
                        <Tooltip>
                          <TooltipTrigger>
                            <Info className="size-4" />
                          </TooltipTrigger>
                          <TooltipContent>
                            <p className="mb-1 font-semibold">
                              Target schema FK column
                            </p>
                            <p className="mb-2">
                              The foreign key column name from/for the target
                              schema.
                            </p>
                            <p className="text-muted-foreground mb-1">
                              <span className="font-medium">O2O/O2M:</span>
                              <br />
                              Leave empty to use the default primary key (id) of
                              the target schema.
                              <br />
                              Only specify if referencing a custom column.
                            </p>
                            <p className="text-muted-foreground">
                              <span className="font-medium">M2M:</span>
                              <br />
                              Leave empty - FK columns are auto-generated in the
                              junction table.
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </FieldLabel>

                      <Input
                        id={f.name}
                        name={f.name}
                        value={f.state.value ?? ""}
                        onBlur={f.handleBlur}
                        onChange={(e) => f.handleChange(e.target.value)}
                        aria-invalid={isInvalid}
                        placeholder="(optional)"
                        autoComplete="auto"
                        disabled={
                          relation?.type === RELATION_TYPE_M2M ||
                          relation?.owner
                        }
                      />
                      {isInvalid && <FieldError errors={f.state.meta.errors} />}
                    </Field>
                  );
                }}
              />

              <form.Field
                name="relation.junction_table"
                children={(f) => {
                  const isInvalid =
                    f.state.meta.isTouched && !f.state.meta.isValid;
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel htmlFor={f.name}>
                        Junction table
                        <Tooltip>
                          <TooltipTrigger>
                            <Info className="size-4" />
                          </TooltipTrigger>
                          <TooltipContent>
                            <p className="mb-1">
                              Custom junction table name for M2M relations
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </FieldLabel>

                      <Input
                        id={f.name}
                        name={f.name}
                        value={f.state.value ?? ""}
                        onBlur={f.handleBlur}
                        onChange={(e) => f.handleChange(e.target.value)}
                        aria-invalid={isInvalid}
                        placeholder="(optional)"
                        autoComplete="auto"
                        disabled={relation?.type !== RELATION_TYPE_M2M}
                      />
                      {isInvalid && <FieldError errors={f.state.meta.errors} />}
                    </Field>
                  );
                }}
              />

              <form.Field
                name="relation.on_update"
                children={(f) => {
                  const isInvalid =
                    f.state.meta.isTouched && !f.state.meta.isValid;
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel htmlFor={f.name}>
                        On Update Action
                        <Tooltip>
                          <TooltipTrigger>
                            <Info className="size-4" />
                          </TooltipTrigger>
                          <TooltipContent>
                            <p className="mb-1">
                              Action to perform on related records when an owner
                              record is updated.
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </FieldLabel>

                      <Select
                        name={f.name}
                        value={f.state.value ?? ""}
                        disabled={
                          relation?.type === RELATION_TYPE_M2M ||
                          relation?.owner
                        }
                        onValueChange={(v) => {
                          f.handleChange(
                            v as (typeof REFERENCE_OPTIONS)[number],
                          );
                        }}
                      >
                        <SelectTrigger
                          aria-invalid={isInvalid}
                          id={f.name}
                        >
                          <SelectValue placeholder="Select" />
                        </SelectTrigger>
                        <SelectContent position="item-aligned">
                          {REFERENCE_OPTIONS.map((option) => (
                            <SelectItem
                              key={option.toLowerCase().replace(" ", "_")}
                              value={option}
                            >
                              {option}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {isInvalid && <FieldError errors={f.state.meta.errors} />}
                    </Field>
                  );
                }}
              />

              <form.Field
                name="relation.on_delete"
                children={(f) => {
                  const isInvalid =
                    f.state.meta.isTouched && !f.state.meta.isValid;
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel htmlFor={f.name}>
                        On Delete Action
                        <Tooltip>
                          <TooltipTrigger>
                            <Info className="size-4" />
                          </TooltipTrigger>
                          <TooltipContent>
                            <p className="mb-1">
                              Action to perform on related records when an owner
                              record is deleted.
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </FieldLabel>

                      <Select
                        name={f.name}
                        value={f.state.value ?? ""}
                        disabled={
                          relation?.type === RELATION_TYPE_M2M ||
                          relation?.owner
                        }
                        onValueChange={(v) => {
                          f.handleChange(
                            v as (typeof REFERENCE_OPTIONS)[number],
                          );
                        }}
                      >
                        <SelectTrigger
                          aria-invalid={isInvalid}
                          id={f.name}
                        >
                          <SelectValue placeholder="Select" />
                        </SelectTrigger>
                        <SelectContent position="item-aligned">
                          {REFERENCE_OPTIONS.map((option) => (
                            <SelectItem
                              key={option.toLowerCase().replace(" ", "_")}
                              value={option}
                            >
                              {option}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {isInvalid && <FieldError errors={f.state.meta.errors} />}
                    </Field>
                  );
                }}
              />
            </FieldGroup>
          </FieldSet>
        )}
      />
    </Fragment>
  );
};
