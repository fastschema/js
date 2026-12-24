import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { AlertError } from "../../fscommon";
import {
  FieldBool,
  FieldRelation,
  useContentEditContext,
} from "../../fspage-content-form";

import type { FieldApiOnChangeType } from "../../fsform/fsform";
import type { RelationFieldDefinition } from "fastschema";

export const AccessRoles = () => {
  const { form, schemaDef } = useContentEditContext();
  const fieldRoles = schemaDef.fields.find((f) => f.name === "roles");
  const fieldActive = schemaDef.fields.find((f) => f.name === "active");
  if (!fieldRoles || !fieldActive) {
    return (
      <AlertError
        error={new Error("Roles or Active field not found in user schema")}
      />
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Access & Roles</CardTitle>
        <form.Field
          name="active"
          children={(field) => (
            <FieldBool
              fieldDef={(() => {
                fieldActive.label = "Active account";
                return fieldActive;
              })()}
              fieldApi={field as unknown as FieldApiOnChangeType}
              renderer="switch_right"
              className="w-auto"
            />
          )}
        />
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <form.Field
            name="roles"
            children={(fieldApi) => {
              return (
                <FieldRelation
                  // A user can be saved without a role.
                  fieldDef={
                    { ...fieldRoles, optional: true } as RelationFieldDefinition
                  }
                  fieldApi={fieldApi as unknown as FieldApiOnChangeType}
                />
              );
            }}
          />

          <p className="text-muted-foreground text-xs">
            Assign permissions by selecting roles from the list. A user without
            a role has no permissions.
          </p>
        </div>
      </CardContent>
    </Card>
  );
};
