import {
  USER_MUTABLE_FIELDS,
  userFormSchema,
  type SchemaDefinition,
  type User,
  type UserFormValues,
} from "fastschema";

import { ContentEditContext } from "../fspage-content-form";
import { focusInvalid } from "../fspage-content-form/focus-invalid";
import { useContentFormDirty } from "../fspage-content-form/use-content-form-dirty";
import {
  CONTENT_FORM_ID,
  useSyncContentFormHandle,
} from "../fspage-content-form/use-content-form-handle";
import { useCreateContentForm } from "../fspage-content-form/use-create-content-form";

import { AccessRoles } from "./_components/access-roles";
import { AccountInfo } from "./_components/account-info";
import { CustomFields } from "./_components/custom-fields";
import { OAuthProvider } from "./_components/oauth-provider";
import { PersonalDetails } from "./_components/personal-details";
import { ProfileImage } from "./_components/profile-image";

import type { UseFormReturnOnChangeType } from "../fsform/fsform";

export interface UserEditPageProps {
  schemaDef: SchemaDefinition;
  initialData?: User;
  onSubmit: (data: UserFormValues) => Promise<void> | void;
}

export const UserEditPage = ({
  schemaDef,
  initialData,
  onSubmit,
}: UserEditPageProps) => {
  const { form, pkValue, getField, isDirty, isSubmitting, canSubmit, reset } =
    useCreateContentForm({
      schemaDef,
      initialData: (initialData || {
        active: true,
        provider: "local",
      }) as UserFormValues | undefined,
      withFiles: true,
      mutableFields: USER_MUTABLE_FIELDS as readonly string[],
      zodSchema: userFormSchema,
      // The form keeps the input if the returned promise is rejected.
      onSubmit: ({ password_confirmation: _, password, ...data }) =>
        onSubmit((password ? { ...data, password } : data) as UserFormValues),
    });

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
        form: form as unknown as UseFormReturnOnChangeType,
        schemaDef,
        pkValue,
        getField,
      }}
    >
      <form
        id={CONTENT_FORM_ID}
        onSubmit={async (e) => {
          e.preventDefault();
          const formElement = e.currentTarget;
          // The page that handles the submit has already shown the error.
          await form.handleSubmit().catch(() => undefined);
          if (!form.state.isValid) focusInvalid(formElement, form.state.errors);
        }}
      >
        <div className="flex flex-col gap-6">
          <AccountInfo />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <PersonalDetails />
            </div>
            <div>
              <ProfileImage />
            </div>
          </div>

          <AccessRoles />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <OAuthProvider />
            <CustomFields />
          </div>
        </div>
      </form>
    </ContentEditContext.Provider>
  );
};
