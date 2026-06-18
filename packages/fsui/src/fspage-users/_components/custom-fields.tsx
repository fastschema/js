import { SYSTEM_USER_FIELDS, type SchemaDefinition } from "fastschema";
import { Settings2 } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { useContentEditContext } from "@/components/fsui/fspage-content-form/context";
import { FieldRenderer } from "@/components/fsui/fspage-content-form/fields-v2";

import type { FieldProps } from "@/components/fsui/fspage-content-form/types";

export const getUserCustomFields = (schemaDef?: SchemaDefinition) =>
  schemaDef?.fields?.filter(
    (f) =>
      !(SYSTEM_USER_FIELDS as readonly string[]).includes(f.name) &&
      !f.immutable,
  ) || [];

export const CustomFields = () => {
  const { form, schemaDef } = useContentEditContext();
  const customFields = getUserCustomFields(schemaDef);
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Settings2 className="text-muted-foreground size-5" />
          Custom Fields
        </CardTitle>
      </CardHeader>
      <CardContent>
        {customFields.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            No custom fields defined for this schema.
          </p>
        ) : (
          <FieldGroup>
            {customFields.map((fieldDef) => (
              <form.Field
                key={fieldDef.name}
                name={fieldDef.name}
                children={(fieldApi) => {
                  const props: FieldProps = {
                    fieldDef,
                    value: fieldApi.state.value,
                    onChange: fieldApi.handleChange,
                    onBlur: fieldApi.handleBlur,
                  };
                  return <FieldRenderer {...props} />;
                }}
              />
            ))}
          </FieldGroup>
        )}
      </CardContent>
    </Card>
  );
};
