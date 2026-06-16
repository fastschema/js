import { useStore } from "@tanstack/react-form";
import { getSchemaField } from "fastschema";
import { SaveIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { FormErrors } from "../../fsform/error";
import {
  FieldRenderer,
  useContentEditContext,
} from "../../fspage-content-form";

import type { FieldApiOnChangeType } from "../../fsform/fsform";
import type { FieldDefinition as FD } from "fastschema";

export const AccountInfo = () => {
  const { form, isEditing, schemaDef } = useContentEditContext();
  const formErrors = useStore(form.store, (state) => state.errors);
  const passwordField = getSchemaField(schemaDef, "password");
  const passwordConfirmField = {
    ...passwordField,
    name: "password_confirmation",
    label: "Confirm Password",
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-row items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            {isEditing ? "Edit User" : "Create New User"}
          </h1>
          <p className="text-muted-foreground text-sm">
            {isEditing
              ? "Update the user account details."
              : "Fill in the details below to onboard a new user into the system."}
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <FormErrors errors={formErrors} />
          <form.Subscribe
            selector={(state) => [state.canSubmit, state.isSubmitting]}
            children={([canSubmit, isSubmitting]) => (
              <Button
                type="submit"
                size="sm"
                disabled={!canSubmit || isSubmitting || formErrors.length > 0}
              >
                <SaveIcon className="size-3.5" />
                {isSubmitting
                  ? "Saving..."
                  : isEditing
                    ? "Update User"
                    : "Create User"}
              </Button>
            )}
          />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Account Information</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <form.Field
            name="username"
            children={(field) => (
              <FieldRenderer
                fieldDef={getSchemaField(schemaDef, "username") as FD}
                fieldApi={field as unknown as FieldApiOnChangeType}
              />
            )}
          />

          <form.Field
            name="email"
            children={(field) => (
              <FieldRenderer
                fieldDef={getSchemaField(schemaDef, "email") as FD}
                fieldApi={field as unknown as FieldApiOnChangeType}
              />
            )}
          />

          <form.Field
            name="password"
            children={(field) => (
              <FieldRenderer
                fieldDef={passwordField as FD}
                fieldApi={field as unknown as FieldApiOnChangeType}
                renderer="password"
              />
            )}
          />

          <form.Field
            name="password_confirmation"
            children={(field) => {
              return (
                <FieldRenderer
                  fieldDef={passwordConfirmField as FD}
                  fieldApi={field as unknown as FieldApiOnChangeType}
                  renderer="password"
                />
              );
            }}
          />
        </CardContent>
      </Card>
    </section>
  );
};
