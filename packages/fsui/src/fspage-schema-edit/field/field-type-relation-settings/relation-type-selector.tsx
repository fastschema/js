import { useStore } from "@tanstack/react-form";

import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldTitle,
} from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  IconRelationM2M,
  IconRelationO2MNonOwner,
  IconRelationO2MOwner,
  IconRelationO2ONonOwner,
  IconRelationO2OOwner,
} from "@/components/fsui/fscommon";

import { useSchemaEditForm } from "../../context";

import type { UseFormReturnOnChangeType } from "@/components/fsui/fsform/fsform";
import type { FieldRelation, fieldDefinitionSchema } from "fastschema";
import type { ReactNode, SVGProps } from "react";

/** How to speak of the records of a schema. */
type Words = { one: string; many: string; table: string };

const wordsFor = (schema: string | undefined, unnamed: Words): Words =>
  schema
    ? {
        one: schema,
        many: `${schema} records`,
        table: `The ${schema} table`,
      }
    : unnamed;

type RelationTypeOption = {
  key: string;
  type: FieldRelation["type"];
  owner?: boolean;
  code: string;
  icon: (props: SVGProps<SVGSVGElement>) => ReactNode;
  /** `self` is the schema in the editor, `other` the related one. */
  title: (self: Words, other: Words) => string;
  detail: (self: Words, other: Words) => string;
};

const relationTypes: RelationTypeOption[] = [
  {
    key: "o2m_non_owner",
    type: "o2m",
    owner: false,
    code: "O2M",
    icon: IconRelationO2MNonOwner,
    title: (self, other) => `Each ${self.one} has one ${other.one}`,
    detail: (self, other) =>
      `Many ${self.many} can share a ${other.one}. ${self.table} stores the link.`,
  },
  {
    key: "o2m_owner",
    type: "o2m",
    owner: true,
    code: "O2M owner",
    icon: IconRelationO2MOwner,
    title: (self, other) => `Each ${self.one} has many ${other.many}`,
    detail: (self, other) =>
      `Each ${other.one} belongs to one ${self.one}. ${other.table} stores the link.`,
  },
  {
    key: "m2m",
    type: "m2m",
    code: "M2M",
    icon: IconRelationM2M,
    title: (self, other) =>
      `Each ${self.one} has many ${other.many}, and the other way round`,
    detail: () => "An extra table stores the links.",
  },
  {
    key: "o2o_owner",
    type: "o2o",
    owner: true,
    code: "O2O owner",
    icon: IconRelationO2OOwner,
    title: (self, other) => `Each ${self.one} has one ${other.one} of its own`,
    detail: (self, other) =>
      `No two ${self.many} share a ${other.one}. ${other.table} stores the link.`,
  },
  {
    key: "o2o_non_owner",
    type: "o2o",
    owner: false,
    code: "O2O",
    icon: IconRelationO2ONonOwner,
    title: (self, other) => `Each ${self.one} belongs to one ${other.one}`,
    detail: (self, other) =>
      `No two ${self.many} share a ${other.one}. ${self.table} stores the link.`,
  },
];

const selectedKey = (type?: FieldRelation["type"], owner?: boolean) =>
  relationTypes.find(
    (option) =>
      option.type === type &&
      (type === "m2m" || Boolean(option.owner) === Boolean(owner)),
  )?.key ?? "";

export const RelationTypeSelector = ({
  form,
}: {
  form: UseFormReturnOnChangeType<typeof fieldDefinitionSchema>;
}) => {
  const schemaForm = useSchemaEditForm();
  const name = useStore(schemaForm.store, (s) => s.values.name);
  const target = useStore(form.store, (s) => s.values.relation?.schema);
  const self = wordsFor(name, {
    one: "record",
    many: "records",
    table: "The table of this schema",
  });
  const other = wordsFor(target, {
    one: "related record",
    many: "related records",
    table: "The related table",
  });

  return (
    <form.Field
      name="relation.type"
      children={(typeField) => (
        <form.Field
          name="relation.owner"
          children={(ownerField) => {
            const isInvalid =
              typeField.state.meta.isTouched && !typeField.state.meta.isValid;

            return (
              <Field data-invalid={isInvalid}>
                <FieldTitle id="relation-type-label">Relation type</FieldTitle>
                <RadioGroup
                  id={typeField.name}
                  aria-labelledby="relation-type-label"
                  value={selectedKey(
                    typeField.state.value,
                    ownerField.state.value,
                  )}
                  onValueChange={(key) => {
                    const option = relationTypes.find((o) => o.key === key);
                    if (!option) return;
                    typeField.handleChange(option.type);
                    ownerField.handleChange(option.owner as never);
                  }}
                  className="gap-2"
                >
                  {relationTypes.map((option) => (
                    <label
                      key={option.key}
                      className="border-input hover:bg-accent/50 has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-accent flex cursor-pointer items-center gap-3 rounded-md border px-3 py-2"
                    >
                      <RadioGroupItem
                        value={option.key}
                        aria-labelledby={`relation-type-${option.key}`}
                        aria-describedby={`relation-type-${option.key}-detail`}
                      />
                      <FieldContent className="min-w-0 gap-0.5">
                        <span
                          id={`relation-type-${option.key}`}
                          className="text-sm font-medium"
                        >
                          {option.title(self, other)}
                        </span>
                        <FieldDescription
                          id={`relation-type-${option.key}-detail`}
                          className="text-xs"
                        >
                          {option.detail(self, other)} ({option.code})
                        </FieldDescription>
                      </FieldContent>
                      <option.icon
                        aria-hidden="true"
                        className="hidden size-10 shrink-0 text-neutral-500 sm:block"
                      />
                    </label>
                  ))}
                </RadioGroup>
                {isInvalid && (
                  <FieldError errors={typeField.state.meta.errors} />
                )}
              </Field>
            );
          }}
        />
      )}
    />
  );
};
