import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, FieldDescription, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

import { useRoleEditContext } from "../context";

export const RoleFields = () => {
  const { form, initialData } = useRoleEditContext();
  const isEditing = !!initialData?.id;

  return (
    <section className="space-y-6">
      {initialData?.id && (
        <form.Field
          name="id"
          children={() => null}
        />
      )}
      <div className="flex flex-row items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            {isEditing ? `Edit Role ${initialData.name}` : "Create New Role"}
          </h1>
          <p className="text-muted-foreground text-sm">
            Define the core identity and scope for this role.
          </p>
        </div>
        <div className="ml-auto">
          <form.Subscribe
            selector={(state) => [state.canSubmit, state.isSubmitting]}
            children={([canSubmit, isSubmitting]) => (
              <Button
                type="submit"
                size="sm"
                disabled={!canSubmit || isSubmitting}
              >
                {isSubmitting
                  ? "Saving..."
                  : isEditing
                    ? "Update Role"
                    : "Create Role"}
              </Button>
            )}
          />
        </div>
      </div>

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
                  />
                  <FieldDescription>
                    Must be unique within the organization.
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
                  </p>
                </div>
                <Switch
                  id="root"
                  checked={(field.state.value as boolean) ?? false}
                  onCheckedChange={(checked) => field.handleChange(checked)}
                />
              </div>
            )}
          />
        </CardContent>
      </Card>
    </section>
  );
};
