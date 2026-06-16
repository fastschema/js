import { getSchemaField } from "fastschema";
import { Upload } from "lucide-react";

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
            />
          )}
        />
        <div className="border-border bg-muted/20 hover:border-primary hover:bg-primary/5 group flex h-48 w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed transition-all">
          <div className="bg-primary/10 mb-3 flex size-12 items-center justify-center rounded-full transition-transform group-hover:scale-110">
            <Upload className="text-primary size-5" />
          </div>
          <p className="text-sm font-medium">Click to upload</p>
          <p className="text-muted-foreground mt-1 text-xs">
            SVG, PNG, JPG (max. 800x400px)
          </p>
        </div>
      </CardContent>
    </Card>
  );
};
