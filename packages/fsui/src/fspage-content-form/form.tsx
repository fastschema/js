import { LoaderIcon, SaveIcon } from "lucide-react";
import { Fragment } from "react";

import { Button } from "@/components/ui/button";

import { FormErrors } from "../fsform/error";

import { ContentEditContext } from "./context";
import { useCreateContentForm } from "./use-create-content-form";

import type { Entity, SchemaDefinition } from "fastschema";

export interface ContentFormProps {
  schemaDefinition: SchemaDefinition;
  initialData?: Entity;
  onSubmit?: (data: Entity) => Promise<void> | void;
  onSuccess?: (data: Entity) => void;
}

export const ContentForm = ({
  schemaDefinition: schemaDef,
  initialData,
  onSubmit,
  onSuccess,
}: ContentFormProps) => {
  const { form, formErrors, pkValue, label, view, zones, getField } =
    useCreateContentForm({
      schemaDef,
      initialData,
      withFiles: true,
      withRelations: true,
      onSubmit,
      onSuccess,
    });

  return (
    <Fragment>
      <ContentEditContext.Provider
        value={{
          form,
          schemaDef,
          pkValue,
          getField,
        }}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            form.handleSubmit();
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-col gap-1 px-1">
              <h2 className="text-xl font-semibold tracking-tight">
                {initialData ? `Edit ${label}` : `Create ${label}`}
              </h2>
              <p className="text-muted-foreground">
                {initialData
                  ? `Update the ${label} record.`
                  : `Create a new ${label} record.`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <FormErrors errors={formErrors} />
              <form.Subscribe
                selector={(state) => [state.canSubmit, state.isSubmitting]}
                children={([canSubmit, isSubmitting]) => (
                  <Button
                    type="submit"
                    size="sm"
                    disabled={
                      !canSubmit || isSubmitting || formErrors.length > 0
                    }
                  >
                    {isSubmitting ? (
                      <Fragment>
                        <LoaderIcon className="animate-spin" />
                        <span>Saving...</span>
                      </Fragment>
                    ) : (
                      <Fragment>
                        <SaveIcon className="size-3.5" />
                        <span>{initialData ? "Update" : "Create"}</span>
                      </Fragment>
                    )}
                  </Button>
                )}
              />
            </div>
          </div>

          <div className="mt-5 px-1">{view.render({ zones })}</div>
        </form>
      </ContentEditContext.Provider>
    </Fragment>
  );
};
