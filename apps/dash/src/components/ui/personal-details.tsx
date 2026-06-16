import { getSchemaField } from "fastschema";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import {
  FieldRenderer,
  useContentEditContext,
} from "../../fspage-content-form";

import type { FieldApiOnChangeType } from "../../fsform/fsform";
import type { FieldDefinition as FD } from "fastschema";

export const PersonalDetails = () => {
  const { form, schemaDef } = useContentEditContext();

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Personal Details</CardTitle>
      </CardHeader>
      <CardContent className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <form.Field
          name="first_name"
          children={(field) => (
            <FieldRenderer
              fieldDef={getSchemaField(schemaDef, "first_name") as FD}
              fieldApi={field as unknown as FieldApiOnChangeType}
            />
          )}
        />

        <form.Field
          name="last_name"
          children={(field) => (
            <FieldRenderer
              fieldDef={getSchemaField(schemaDef, "last_name") as FD}
              fieldApi={field as unknown as FieldApiOnChangeType}
            />
          )}
        />

        <div className="md:col-span-2">
          <form.Field
            name="bio"
            children={(field) => (
              <FieldRenderer
                fieldDef={getSchemaField(schemaDef, "bio") as FD}
                fieldApi={field as unknown as FieldApiOnChangeType}
                renderer="textarea"
              />
            )}
          />
        </div>
      </CardContent>
    </Card>
  );
};
