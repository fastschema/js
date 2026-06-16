import { Plus } from "lucide-react";
import { Fragment, useCallback, useRef } from "react";

import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLegend,
  FieldSeparator,
  FieldSet,
} from "@/components/ui/field";

import { EnumsDnd, generateId } from "./dnd";

import type { UseFormReturnOnChangeType } from "@/components/fsui/fsform/fsform";
import type { fieldDefinitionSchema } from "fastschema";

export const FieldTypeEnumSettings = ({
  form,
}: {
  form: UseFormReturnOnChangeType<typeof fieldDefinitionSchema>;
}) => {
  const bottomRef = useRef<HTMLDivElement>(null);
  const scrollToBottom = useCallback(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  const handleAddItem = () => {
    // form.pushFieldValue("enums", {
    //   value: "",
    //   label: "",
    //   id: generateId(),
    // });
    const nextEnums = [
      ...(form.state.values.enums ?? []),
      {
        value: "",
        label: "",
        id: generateId(),
      },
    ];

    form.setFieldValue("enums", nextEnums);
    scrollToBottom();
  };

  return (
    <Fragment>
      <FieldSeparator />
      <FieldSet>
        <FieldLegend>Enum Field Settings</FieldLegend>
        <FieldDescription>
          Configure settings specific to enum fields.
        </FieldDescription>
        <FieldGroup>
          <Field>
            <form.Field
              name="enums"
              mode="array"
              children={(f) => {
                const isInvalid =
                  f.state.meta.isTouched && !f.state.meta.isValid;
                return isInvalid && <FieldError errors={f.state.meta.errors} />;
              }}
            />
            <EnumsDnd form={form} />

            <Field orientation="responsive">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full cursor-pointer"
                onClick={handleAddItem}
              >
                <Plus />
                Add Enum Item
              </Button>
            </Field>
            <div
              ref={bottomRef}
              className="pt-10"
            />
          </Field>
        </FieldGroup>
      </FieldSet>
    </Fragment>
  );
};
