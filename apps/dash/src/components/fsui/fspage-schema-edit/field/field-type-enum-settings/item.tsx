import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Trash2 } from "lucide-react";
import { Fragment } from "react/jsx-runtime";

import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { Field, FieldError } from "@/components/ui/field";
import { InputGroup, InputGroupInput } from "@/components/ui/input-group";
import { Item, ItemContent, ItemMedia } from "@/components/ui/item";
import { PopConfirm } from "@/components/fsui/fscommon/pop-confirm";

import type { UseFormReturnOnChangeType } from "@/components/fsui/fsform/fsform";
import type { FieldEnum, fieldDefinitionSchema } from "fastschema";

export const SortableEnumItem = ({
  form,
  item,
  index,
}: {
  form: UseFormReturnOnChangeType<typeof fieldDefinitionSchema>;
  item: FieldEnum;
  index: number;
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
  } = useSortable({ id: item.id as string });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      className="flex flex-col gap-2"
      ref={setNodeRef}
      style={style}
    >
      <Fragment>
        <Item
          variant="outline"
          size="sm"
          className="w-full gap-1 border-0 p-1"
          style={{
            boxShadow:
              "0 0 #0000, 0 0 #0000, 0px 2px 4px 0px rgba(0, 0, 0, 0.14), 0px 0px 2px 0px rgba(0, 0, 0, 0.12)",
          }}
        >
          <ItemMedia>
            <Button
              ref={setActivatorNodeRef}
              type="button"
              variant="ghost"
              size="icon"
              className="text-muted-foreground cursor-move touch-none select-none"
              {...attributes}
              {...listeners}
              aria-label={`Move value ${item.value}`}
            >
              <GripVertical className="size-4" />
            </Button>
          </ItemMedia>

          <ItemContent className="flex flex-row gap-1">
            <ButtonGroup className="w-full items-start">
              <InputGroup className="h-full min-h-9">
                <form.Field
                  name={`enums[${index}].value`}
                  children={(f) => {
                    const isInvalid =
                      f.state.meta.isTouched && !f.state.meta.isValid;
                    return (
                      <Field
                        data-invalid={isInvalid}
                        className="items-start gap-0"
                      >
                        <InputGroupInput
                          placeholder="Value"
                          id={f.name}
                          name={f.name}
                          value={f.state.value ?? ""}
                          onBlur={f.handleBlur}
                          onChange={(e) => f.handleChange(e.target.value)}
                          aria-invalid={isInvalid}
                        />
                        {isInvalid && (
                          <FieldError
                            className="px-3 pb-1 text-xs"
                            errors={f.state.meta.errors}
                          />
                        )}
                      </Field>
                    );
                  }}
                />
              </InputGroup>

              <InputGroup className="h-full min-h-9">
                <form.Field
                  name={`enums[${index}].label`}
                  children={(f) => {
                    const isInvalid =
                      f.state.meta.isTouched && !f.state.meta.isValid;
                    return (
                      <Field
                        data-invalid={isInvalid}
                        className="items-start gap-1"
                      >
                        <InputGroupInput
                          placeholder="Label"
                          id={f.name}
                          name={f.name}
                          value={f.state.value ?? ""}
                          onBlur={f.handleBlur}
                          onChange={(e) => f.handleChange(e.target.value)}
                          aria-invalid={isInvalid}
                        />
                        {isInvalid && (
                          <FieldError
                            className="px-3 pb-1 text-xs"
                            errors={f.state.meta.errors}
                          />
                        )}
                      </Field>
                    );
                  }}
                />
              </InputGroup>
            </ButtonGroup>

            <PopConfirm
              onConfirm={() => {
                // form.removeFieldValue("enums", index)
                const currentEnums = form.state.values.enums ?? [];
                const nextEnums = currentEnums.filter(
                  (_, itemIndex) => itemIndex !== index,
                );

                form.setFieldValue("enums", nextEnums);
              }}
              confirmLabel="Delete value"
              description="The value is removed when you save the schema."
            >
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label={`Delete value ${item.value}`}
                className="text-muted-foreground cursor-pointer self-center select-none"
              >
                <Trash2 className="size-4" />
              </Button>
            </PopConfirm>
          </ItemContent>
        </Item>
      </Fragment>
    </div>
  );
};
