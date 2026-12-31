import { useStore } from "@tanstack/react-form";

import { FormErrors } from "../fsform/error";

import { ContentEditContext } from "./context";
import { focusInvalid } from "./focus-invalid";
import { useContentFormDirty } from "./use-content-form-dirty";
import {
  CONTENT_FORM_ID,
  useSyncContentFormHandle,
} from "./use-content-form-handle";
import { useCreateContentForm } from "./use-create-content-form";
import { VersionConflictDialog } from "./version-conflict-dialog";

import type { RenderVersionActor } from "./version-conflict-dialog";
import type { Entity, SchemaDefinition } from "fastschema";

export interface ContentFormProps {
  schemaDefinition: SchemaDefinition;
  initialData?: Entity;
  onSubmit?: (data: Entity) => Promise<void> | void;
  onSuccess?: (data: Entity) => void;
  /** The version of the initial data, if the schema has versions. */
  baseVersion?: number;
  /** Loads the initial data again, to discard the changes for a newer version. */
  onReload?: () => void;
  renderActor?: RenderVersionActor;
}

export const ContentForm = ({
  schemaDefinition: schemaDef,
  initialData,
  onSubmit,
  onSuccess,
  baseVersion,
  onReload,
  renderActor,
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
    conflict,
    conflictBase,
    updateRecord,
    getVersion,
    inOrder,
    closeConflict,
    overwrite,
  } = useCreateContentForm({
    schemaDef,
    initialData,
    baseVersion,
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
    getVersion,
    inOrder,
  });
  useContentFormDirty({ isDirty, isSubmitting, isEditing: Boolean(pkValue) });

  return (
    <ContentEditContext.Provider
      value={{
        form,
        schemaDef,
        pkValue,
        getField,
        updateRecord,
      }}
    >
      <form
        id={CONTENT_FORM_ID}
        className="flex flex-1 flex-col"
        onSubmit={async (event) => {
          event.preventDefault();
          const formElement = event.currentTarget;
          // The error of a failed save was already shown.
          await form.handleSubmit().catch(() => undefined);
          if (!form.state.isValid) focusInvalid(formElement, form.state.errors);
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
      {pkValue && baseVersion !== undefined && (
        <VersionConflictDialog
          schemaDef={schemaDef}
          id={pkValue}
          baseVersion={conflictBase}
          conflict={conflict}
          renderActor={renderActor}
          onClose={closeConflict}
          onOverwrite={overwrite}
          onReload={
            onReload &&
            (() => {
              closeConflict();
              reset();
              onReload();
            })
          }
        />
      )}
    </ContentEditContext.Provider>
  );
};
