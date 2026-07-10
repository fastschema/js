import { useStore } from "@tanstack/react-form";
import { getSchemaField } from "fastschema";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { FormErrors } from "../../fsform/error";
import {
  FieldRenderer,
  useContentEditContext,
} from "../../fspage-content-form";

import type { FieldApiOnChangeType } from "../../fsform/fsform";
import type { FieldDefinition as FD } from "fastschema";

export const AccountInfo = () => {
  const { form, schemaDef } = useContentEditContext();
  const formErrors = useStore(form.store, (state) => state.errors);
  const passwordField = getSchemaField(schemaDef, "password");
  const passwordConfirmField = {
    ...passwordField,
    name: "password_confirmation",
    label: "Confirm Password",
  };

  return (
    <section className="space-y-6">
      {/* Title, subtitle and Save live in the page header. */}
      {formErrors.length > 0 && <FormErrors errors={formErrors} />}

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
