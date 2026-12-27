import { getSchemaField } from "fastschema";
import { KeyRound } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  FieldRenderer,
  useContentEditContext,
} from "../../fspage-content-form";

import type { FieldApiOnChangeType } from "../../fsform/fsform";
import type { FieldDefinition as FD } from "fastschema";

export const OAuthProvider = () => {
  const { form, schemaDef } = useContentEditContext();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <KeyRound className="text-muted-foreground size-5" />
          OAuth Provider Info
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <form.Field
          name="provider"
          children={(field) => (
            <FieldRenderer
              fieldDef={getSchemaField(schemaDef, "provider") as FD}
              fieldApi={field as unknown as FieldApiOnChangeType}
            />
          )}
        />

        <form.Field
          name="provider_id"
          children={(field) => (
            <FieldRenderer
              fieldDef={getSchemaField(schemaDef, "provider_id") as FD}
              fieldApi={field as unknown as FieldApiOnChangeType}
            />
          )}
        />

        {/* Only accounts of OpenID Connect have it, and only newer servers. */}
        {getSchemaField(schemaDef, "provider_issuer") && (
          <form.Field
            name="provider_issuer"
            children={(field) => (
              <FieldRenderer
                fieldDef={getSchemaField(schemaDef, "provider_issuer") as FD}
                fieldApi={field as unknown as FieldApiOnChangeType}
              />
            )}
          />
        )}

        <form.Field
          name="provider_username"
          children={(field) => (
            <FieldRenderer
              fieldDef={getSchemaField(schemaDef, "provider_username") as FD}
              fieldApi={field as unknown as FieldApiOnChangeType}
            />
          )}
        />

        <form.Field
          name="provider_profile_image"
          children={(field) => {
            const isInvalid =
              field.state.meta.isTouched && !field.state.meta.isValid;
            const avatarUrl = (field.state.value as string) ?? "";
            return (
              <div className="flex items-center gap-4">
                <Avatar className="border-border size-12 border">
                  {avatarUrl && (
                    <AvatarImage
                      src={avatarUrl}
                      alt="Avatar"
                    />
                  )}
                  <AvatarFallback className="bg-muted text-muted-foreground">
                    ?
                  </AvatarFallback>
                </Avatar>
                <Field
                  data-invalid={isInvalid}
                  className="flex-1"
                >
                  <Label htmlFor="provider_profile_image">Avatar URL</Label>
                  <Input
                    id="provider_profile_image"
                    name="provider_profile_image"
                    type="text"
                    value={avatarUrl}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    aria-invalid={isInvalid}
                    placeholder="https://..."
                  />
                  {isInvalid && <FieldError errors={field.state.meta.errors} />}
                </Field>
              </div>
            );
          }}
        />
      </CardContent>
    </Card>
  );
};
