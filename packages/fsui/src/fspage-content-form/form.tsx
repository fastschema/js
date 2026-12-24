import { useStore } from "@tanstack/react-form";

import { FormErrors, invalidFields } from "../fsform/error";

import { ContentEditContext } from "./context";
import { useContentFormDirty } from "./use-content-form-dirty";
import {
  CONTENT_FORM_ID,
  useSyncContentFormHandle,
} from "./use-content-form-handle";
import { useCreateContentForm } from "./use-create-content-form";

import type { Entity, SchemaDefinition } from "fastschema";

export interface ContentFormProps {
  schemaDefinition: SchemaDefinition;
  initialData?: Entity;
  onSubmit?: (data: Entity) => Promise<void> | void;
  onSuccess?: (data: Entity) => void;
}

// A rejected submit leaves the offending control focused, so the user lands on
// the message rather than hunting for it. Every control has its field as id.
const focusFirst = (form: HTMLFormElement, fields: Map<string, string>) =>
  Array.from(form.querySelectorAll<HTMLElement>("[id]"))
    .find((element) => fields.has(element.id))
    ?.focus();

export const ContentForm = ({
  schemaDefinition: schemaDef,
  initialData,
  onSubmit,
  onSuccess,
}: ContentFormProps) => {
  const {
    form,
    formErrors,
    isDirty,
    isSubmitting,
    canSubmit,
    reset,
    resetCount,
    pkValue,
    getField,
    view,
    zones,
  } = useCreateContentForm({
    schemaDef,
    initialData,
    withFiles: true,
    withRelations: true,
    onSubmit,
    onSuccess,
  });

  const hasSubmitted = useStore(
    form.store,
    (state) => state.submissionAttempts > 0,
  );

  useSyncContentFormHandle({
    isDirty,
    isSubmitting,
    canSubmit,
    reset,
  });
  useContentFormDirty({ isDirty, isSubmitting, isEditing: Boolean(pkValue) });

  return (
    <ContentEditContext.Provider
      value={{
        form,
        schemaDef,
        pkValue,
        getField,
      }}
    >
      <form
        id={CONTENT_FORM_ID}
        className="flex flex-1 flex-col"
        onSubmit={async (event) => {
          event.preventDefault();
          const formElement = event.currentTarget;
          await form.handleSubmit();
          if (!form.state.isValid) {
            focusFirst(formElement, invalidFields(form.state.errors));
          }
        }}
      >
        {/* On create, required fields are empty until the user gets to them. */}
        {formErrors.length > 0 && (hasSubmitted || Boolean(pkValue)) && (
          <div className="mb-4">
            <FormErrors
              errors={formErrors}
              getLabel={(name) => getField(name)?.label}
              onSelect={(name) => {
                form.setFieldMeta(name, (meta) => ({
                  ...meta,
                  isTouched: true,
                }));
                document.getElementById(name)?.focus();
              }}
            />
          </div>
        )}
        {/* The layout view owns its own grid classes, so the column divider is
            stretched to the page height from the outside: a short form would
            otherwise leave the rule hanging halfway down. */}
        <div
          key={resetCount}
          className="flex flex-1 flex-col [&>div]:flex-1"
        >
          {view.render({ zones })}
        </div>
      </form>
    </ContentEditContext.Provider>
  );
};
