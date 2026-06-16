import { useForm } from "@tanstack/react-form";
import React from "react";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { FormFieldError } from "./form-field-error";

import type { Schema } from "../schema";

const nameSchema = z
  .string()
  .min(1, "Schema name is required")
  .regex(/^[a-z_][a-z0-9_]*$/i, "Must be a valid identifier");
const namespaceSchema = z
  .string()
  .min(1, "Namespace is required")
  .regex(/^[a-z_][a-z0-9_]*$/i, "Must be a valid identifier");
const labelFieldSchema = z.string().min(1, "Label field is required");

interface SchemaInfoModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  schema: Schema | null;
  onSave: (updates: {
    name: string;
    namespace: string;
    label_field: string;
  }) => void;
}

export const SchemaInfoModal: React.FC<SchemaInfoModalProps> = ({
  open,
  onOpenChange,
  schema,
  onSave,
}) => {
  const form = useForm({
    defaultValues: {
      name: schema?.name || "",
      namespace: schema?.namespace || "",
      labelField: schema?.label_field || "",
    },
    onSubmit: async ({ value }) => {
      onSave({
        name: value.name,
        namespace: value.namespace,
        label_field: value.labelField,
      });
      onOpenChange(false);
    },
  });

  React.useEffect(() => {
    if (schema && open) {
      form.reset();
      form.setFieldValue("name", schema.name);
      form.setFieldValue("namespace", schema.namespace);
      form.setFieldValue("labelField", schema.label_field);
    }
  }, [schema, open]);

  const fieldOptions =
    schema?.fields.filter((f) => f.type !== "relation").map((f) => f.name) ||
    [];

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Schema Info</DialogTitle>
        </DialogHeader>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            form.handleSubmit();
          }}
          className="space-y-4"
        >
          <form.Field
            name="name"
            validators={{
              onChange: ({ value }) => {
                const result = nameSchema.safeParse(value);
                return result.success
                  ? undefined
                  : result.error.issues[0]?.message;
              },
            }}
            children={(field) => (
              <div className="space-y-2">
                <Label htmlFor="schemaName">Schema Name</Label>
                <Input
                  id="schemaName"
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  placeholder="schema_name"
                  className="font-mono"
                />
                <FormFieldError errors={field.state.meta.errors as string[]} />
              </div>
            )}
          />

          <form.Field
            name="namespace"
            validators={{
              onChange: ({ value }) => {
                const result = namespaceSchema.safeParse(value);
                return result.success
                  ? undefined
                  : result.error.issues[0]?.message;
              },
            }}
            children={(field) => (
              <div className="space-y-2">
                <Label htmlFor="namespace">Namespace</Label>
                <Input
                  id="namespace"
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  placeholder="namespace"
                  className="font-mono"
                />
                <FormFieldError errors={field.state.meta.errors as string[]} />
              </div>
            )}
          />

          <form.Field
            name="labelField"
            validators={{
              onChange: ({ value }) => {
                const result = labelFieldSchema.safeParse(value);
                return result.success
                  ? undefined
                  : result.error.issues[0]?.message;
              },
            }}
            children={(field) => (
              <div className="space-y-2">
                <Label htmlFor="labelField">Label Field</Label>
                <Input
                  id="labelField"
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  placeholder="label_field"
                  className="font-mono"
                />
                <FormFieldError errors={field.state.meta.errors as string[]} />
                {fieldOptions.length > 0 && (
                  <p className="text-muted-foreground text-xs">
                    Available fields: {fieldOptions.join(", ")}
                  </p>
                )}
              </div>
            )}
          />

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <form.Subscribe
              selector={(state) => [state.canSubmit, state.isSubmitting]}
              children={([canSubmit, isSubmitting]) => (
                <Button
                  type="submit"
                  disabled={!canSubmit || isSubmitting}
                >
                  Save Changes
                </Button>
              )}
            />
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
