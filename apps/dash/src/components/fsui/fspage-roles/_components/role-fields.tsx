import { useState } from "react";

import { ConfirmDialog } from "@/components/fsui/fscommon";
import { Card, CardContent } from "@/components/ui/card";
import { Field, FieldDescription, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

import type { Role } from "fastschema";
import { useRoleEditContext } from "../context";

const DEFAULT_ROLES = ["Admin", "User", "Guest"];

// The server refuses these changes. A default role is known by its system flag, and the
// names of the roles for guests and new users always count.
const getRoleLocks = (role?: Role) => {
  const name = role?.name ?? "";
  const isAdmin = name === "Admin";
  const isGuestOrUser = name === "Guest" || name === "User";
  return {
    name: Boolean(role?.system) && DEFAULT_ROLES.includes(name),
    keepsRoot: Boolean(role?.system && role.root) && isAdmin,
    neverRoot:
      !role?.root && (isGuestOrUser || (Boolean(role?.system) && !isAdmin)),
  };
};

export const RoleFields = () => {
  const { form, initialData } = useRoleEditContext();
  const [confirmingRoot, setConfirmingRoot] = useState(false);
  const locks = getRoleLocks(initialData);

  return (
    <section className="space-y-6">
      {initialData?.id && (
        <form.Field
          name="id"
          children={() => null}
        />
      )}
      {/* Title, subtitle and Save live in the page header. */}

      <Card>
        <CardContent className="space-y-6">
          <form.Field
            name="name"
            children={(field) => {
              const isInvalid =
                field.state.meta.isTouched && !field.state.meta.isValid;
              return (
                <Field data-invalid={isInvalid}>
                  <Label htmlFor="name">Role Name</Label>
                  <Input
                    id="name"
                    name="name"
                    type="text"
                    value={(field.state.value as string) ?? ""}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    aria-invalid={isInvalid}
                    placeholder="e.g. Content Editor"
                    autoComplete="on"
                    disabled={locks.name}
                  />
                  <FieldDescription>
                    {locks.name
                      ? "Default roles cannot be renamed."
                      : "Must be unique within the organization."}
                  </FieldDescription>
                  {isInvalid && <FieldError errors={field.state.meta.errors} />}
                </Field>
              );
            }}
          />

          <form.Field
            name="description"
            children={(field) => {
              const isInvalid =
                field.state.meta.isTouched && !field.state.meta.isValid;
              return (
                <Field data-invalid={isInvalid}>
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    name="description"
                    value={(field.state.value as string) ?? ""}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    aria-invalid={isInvalid}
                    placeholder="Describe the responsibilities associated with this role..."
                    rows={3}
                  />
                  {isInvalid && <FieldError errors={field.state.meta.errors} />}
                </Field>
              );
            }}
          />

          <form.Field
            name="root"
            children={(field) => (
              <div className="border-border bg-muted/20 flex items-center justify-between rounded-lg border p-4">
                <div className="space-y-0.5">
                  <Label
                    htmlFor="root"
                    className="text-sm font-medium"
                  >
                    Root Privileges
                  </Label>
                  <p className="text-muted-foreground text-sm">
                    Grant full, unrestricted access to all resources.
                    {locks.keepsRoot && " This default role always has them."}
                    {locks.neverRoot && " This default role cannot get them."}
                  </p>
                </div>
                <Switch
                  id="root"
                  checked={(field.state.value as boolean) ?? false}
                  disabled={locks.keepsRoot || locks.neverRoot}
                  onCheckedChange={(checked) =>
                    checked
                      ? setConfirmingRoot(true)
                      : field.handleChange(false)
                  }
                />
                <ConfirmDialog
                  open={confirmingRoot}
                  onOpenChange={setConfirmingRoot}
                  title="Give this role root privileges?"
                  description="Every user with this role can read and change everything, also users, roles and schemas. The permissions of the role no longer matter. It takes effect when you save."
                  confirmLabel="Give root privileges"
                  onConfirm={() => field.handleChange(true)}
                />
              </div>
            )}
          />
        </CardContent>
      </Card>
    </section>
  );
};
