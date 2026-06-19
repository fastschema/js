import { getSchemaField } from "fastschema";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import {
  FieldRenderer,
  useContentEditContext,
} from "../../fspage-content-form";

import type { FieldApiOnChangeType } from "../../fsform/fsform";
import type { FieldDefinition as FD } from "fastschema";

export const ProfileImage = () => {
  const { form, schemaDef } = useContentEditContext();
  return (
    <Card className="flex h-full flex-col">
      <CardHeader>
        <CardTitle>Profile Image</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col items-center justify-center">
        <form.Field
          name="avatar"
          children={(field) => (
            <FieldRenderer
              fieldDef={getSchemaField(schemaDef, "avatar") as FD}
              fieldApi={field as unknown as FieldApiOnChangeType}
              rendererOptions={{ variant: "dropzone" }}
            />
          )}
        />
      </CardContent>
    </Card>
  );
};
