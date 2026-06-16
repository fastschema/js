import { Fragment, type ReactNode, type SVGProps } from "react";

import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
} from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/components/ui/utils";
import {
  IconRelationM2M,
  IconRelationO2MNonOwner,
  IconRelationO2MOwner,
  IconRelationO2ONonOwner,
  IconRelationO2OOwner,
} from "@/components/fsui/fscommon";

import type { UseFormReturnOnChangeType } from "@/components/ui/fsform";
import type { FieldRelation, fieldDefinitionSchema } from "fastschema";

export const relationTypes: {
  type: "o2o_owner" | "o2o_non_owner" | "o2m_owner" | "o2m_non_owner" | "m2m";
  icon: (props: SVGProps<SVGSVGElement>) => ReactNode;
  label: ReactNode;
  description: ReactNode;
}[] = [
  {
    type: "o2o_owner",
    icon: IconRelationO2OOwner,
    label: <p>O2O Owner</p>,
    description: (
      <Fragment>
        <p>One-to-one</p>
        <p>This side is the owner.</p>
        <p>The other side stores the foreign key.</p>
        <p>Example: User (owner) → Profile (has user_id foreign key)</p>
      </Fragment>
    ),
  },
  {
    type: "o2o_non_owner",
    icon: IconRelationO2ONonOwner,
    label: <p>O2O</p>,
    description: (
      <Fragment>
        <p>One-to-one</p>
        <p>This side is NOT the owner and stores the foreign key.</p>
        <p>Example: Profile (has user_id foreign key) → User (owner)</p>
      </Fragment>
    ),
  },
  {
    type: "o2m_owner",
    icon: IconRelationO2MOwner,
    label: <p>O2M Owner</p>,
    description: (
      <Fragment>
        <p>One-to-many</p>
        <p>This side is the owner (the &apos;one&apos;).</p>
        <p>The other side stores the foreign key.</p>
        <p>Example: Post (owner) → Comments (has post_id foreign key)</p>
      </Fragment>
    ),
  },
  {
    type: "o2m_non_owner",
    icon: IconRelationO2MNonOwner,
    label: <p>O2M</p>,
    description: (
      <Fragment>
        <p>Many-to-one</p>
        <p>
          This side is NOT the owner (the &apos;many&apos;) and stores the
          foreign key.
        </p>
        <p>Example: Comment (has post_id foreign key) → Post (owner)</p>
      </Fragment>
    ),
  },
  {
    type: "m2m",
    icon: IconRelationM2M,
    label: <p>M2M</p>,
    description: (
      <Fragment>
        <p>Many-to-many</p>
        <p>Uses a junction table. No owner.</p>
        <p>Both sides can have multiple.</p>
        <p>Example: Posts ↔ Categories</p>
      </Fragment>
    ),
  },
];

const RELATION_TYPE_MAP: Record<
  string,
  {
    type: FieldRelation["type"];
    owner?: boolean;
  }
> = {
  o2o_owner: { type: "o2o", owner: true },
  o2o_non_owner: { type: "o2o", owner: false },
  o2m_owner: { type: "o2m", owner: true },
  o2m_non_owner: { type: "o2m", owner: false },
  m2m: { type: "m2m", owner: undefined },
};

export const getCompositeKey = (
  type?: FieldRelation["type"],
  owner?: boolean,
): string => {
  if (!type) return "o2o_owner";

  // M2M relations don't have an owner concept, so return "m2m" directly
  if (type === "m2m") return "m2m";

  for (const [key, value] of Object.entries(RELATION_TYPE_MAP)) {
    if (value.type === type && value.owner === owner) {
      return key;
    }
  }

  return "o2o_owner";
};

export const parseCompositeKey = (
  key: string,
): { type: FieldRelation["type"]; owner?: boolean } => {
  return RELATION_TYPE_MAP[key] || { type: "o2o", owner: true };
};

export const RelationTypeSelector = ({
  form,
}: {
  form: UseFormReturnOnChangeType<typeof fieldDefinitionSchema>;
}) => {
  return (
    <form.Field
      name="relation.type"
      children={(typeField) => {
        return (
          <form.Field
            name="relation.owner"
            children={(ownerField) => {
              const isInvalid =
                typeField.state.meta.isTouched && !typeField.state.meta.isValid;

              const currentCompositeKey = getCompositeKey(
                typeField.state.value,
                ownerField.state.value,
              );

              const handleChange = (compositeKey: string) => {
                const { type, owner } = parseCompositeKey(compositeKey);
                typeField.handleChange(type);
                ownerField.handleChange(owner as never);
              };

              return (
                <Field data-invalid={isInvalid}>
                  <FieldContent>
                    <span className="group/field-label peer/field-label has-data-[state=checked]:bg-primary/5 has-data-[state=checked]:border-primary dark:has-data-[state=checked]:bg-primary/10 flex w-fit items-center gap-2 text-sm leading-snug font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 group-data-[disabled=true]/field:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50 has-[>[data-slot=field]]:w-full has-[>[data-slot=field]]:flex-col has-[>[data-slot=field]]:rounded-md has-[>[data-slot=field]]:border [&>*]:data-[slot=field]:p-4">
                      Relation type
                    </span>
                    <FieldDescription>
                      Select the type of relation for this field.
                    </FieldDescription>
                    <div className="mt-2 w-full">
                      <RadioGroup
                        id={typeField.name}
                        value={currentCompositeKey}
                        onValueChange={handleChange}
                        className="grid w-full grid-cols-5 gap-2 select-none"
                      >
                        {relationTypes.map((rt) => (
                          <Tooltip key={rt.type}>
                            <TooltipTrigger asChild>
                              <label
                                className={cn(
                                  "hover:bg-accent hover:text-accent-foreground has-[:checked]:border-primary has-[:checked]:bg-accent relative flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-md border-3",
                                  currentCompositeKey === rt.type
                                    ? "bg-accent text-accent-foreground border-primary"
                                    : "border-input",
                                )}
                              >
                                <RadioGroupItem
                                  value={rt.type}
                                  className="absolute top-2 right-2 hidden cursor-pointer"
                                />
                                <rt.icon className="size-16 text-neutral-500" />
                                <span className="text-center text-xs font-medium">
                                  {rt.label}
                                </span>
                              </label>
                            </TooltipTrigger>
                            <TooltipContent>{rt.description}</TooltipContent>
                          </Tooltip>
                        ))}
                      </RadioGroup>
                    </div>
                  </FieldContent>
                  {isInvalid && (
                    <FieldError errors={typeField.state.meta.errors} />
                  )}
                </Field>
              );
            }}
          />
        );
      }}
    />
  );
};
