import { FilePenLine } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { Field, FieldError } from "@/components/ui/field";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/components/ui/utils";
import { schemaContentViews } from "@/components/fsui/fscommon";

import { useSchemaEditForm } from "../context";

export const SchemaFormViewSelector = ({
  active,
  onClick,
}: {
  active?: boolean;
  onClick?: () => void;
}) => {
  const form = useSchemaEditForm();
  return (
    <div className="flex flex-row items-center justify-between">
      <form.Field
        name="settings.form.active_view"
        children={(field) => {
          const isInvalid =
            field.state.meta.isTouched && !field.state.meta.isValid;
          return (
            <Field data-invalid={isInvalid}>
              <ButtonGroup>
                <Button
                  variant={active ? "secondary" : "outline"}
                  className={cn("cursor-pointer", active && "border")}
                  type="button"
                  onClick={onClick}
                >
                  <FilePenLine />
                  Form view
                </Button>
                {schemaContentViews.map((layout) => (
                  <Tooltip key={layout.id}>
                    <TooltipTrigger asChild>
                      <Button
                        size="icon"
                        type="button"
                        variant={
                          field.state.value === layout.id
                            ? "default"
                            : "outline"
                        }
                        disabled={!active}
                        className={cn(
                          "cursor-pointer",
                          active && "border",
                          field.state.value === layout.id && "border-primary",
                        )}
                        onClick={() => field.handleChange(layout.id)}
                      >
                        {layout.icon}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>{layout.name}</p>
                    </TooltipContent>
                  </Tooltip>
                ))}
                {isInvalid && <FieldError errors={field.state.meta.errors} />}
              </ButtonGroup>
            </Field>
          );
        }}
      />
    </div>
  );
};
