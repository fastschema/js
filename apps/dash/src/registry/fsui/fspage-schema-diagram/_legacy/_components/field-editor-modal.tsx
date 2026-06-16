import { useForm } from "@tanstack/react-form";
import { Trash2 } from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

import { FormFieldError } from "./form-field-error";

import type { RelationType, SchemaField, SchemaFile } from "../schema";

interface FieldEditorModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  field: SchemaField | null;
  schemaName: string;
  availableSchemas: SchemaFile[];
  onSave: (field: SchemaField) => void;
  onDelete?: () => void;
  mode: "add" | "edit";
}

const FIELD_TYPES = [
  "string",
  "text",
  "number",
  "boolean",
  "datetime",
  "date",
  "json",
  "relation",
];

const RELATION_TYPES: { value: RelationType; label: string }[] = [
  { value: "o2o", label: "One to One" },
  { value: "o2m", label: "One to Many" },
  { value: "m2o", label: "Many to One" },
  { value: "m2m", label: "Many to Many" },
];

const fieldNameSchema = z
  .string()
  .min(1, "Field name is required")
  .regex(/^[a-z_][a-z0-9_]*$/i, "Must be a valid identifier");
const labelSchema = z.string().min(1, "Label is required");

export const FieldEditorModal: React.FC<FieldEditorModalProps> = ({
  open,
  onOpenChange,
  field,
  schemaName,
  availableSchemas,
  onSave,
  onDelete,
  mode,
}) => {
  const form = useForm({
    defaultValues: {
      name: field?.name || "",
      label: field?.label || "",
      type: field?.type || "string",
      optional: field?.optional || false,
      relationType: (field?.relation?.type || "m2o") as RelationType,
      relationSchema: field?.relation?.schema || "",
      relationField: field?.relation?.field || "",
      relationOwner: field?.relation?.owner || false,
    },
    onSubmit: async ({ value }) => {
      const finalField: SchemaField = {
        name: value.name,
        label: value.label,
        type: value.type,
        optional: value.optional,
        relation:
          value.type === "relation"
            ? {
                type: value.relationType,
                schema: value.relationSchema,
                field: value.relationField,
                owner: value.relationOwner,
              }
            : undefined,
      };
      onSave(finalField);
      onOpenChange(false);
    },
  });

  React.useEffect(() => {
    if (open) {
      form.reset();
      form.setFieldValue("name", field?.name || "");
      form.setFieldValue("label", field?.label || "");
      form.setFieldValue("type", field?.type || "string");
      form.setFieldValue("optional", field?.optional || false);
      form.setFieldValue(
        "relationType",
        (field?.relation?.type || "m2o") as RelationType,
      );
      form.setFieldValue("relationSchema", field?.relation?.schema || "");
      form.setFieldValue("relationField", field?.relation?.field || "");
      form.setFieldValue("relationOwner", field?.relation?.owner || false);
    }
  }, [field, open]);

  const targetSchemaOptions = availableSchemas
    .map((s) => s.schema.name)
    .filter((name) => name !== schemaName);

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {mode === "add" ? "Add Field" : "Edit Field"}
          </DialogTitle>
        </DialogHeader>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            form.handleSubmit();
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-4">
            <form.Field
              name="name"
              validators={{
                onChange: ({ value }) => {
                  const result = fieldNameSchema.safeParse(value);
                  return result.success
                    ? undefined
                    : result.error.issues[0]?.message;
                },
              }}
              children={(f) => (
                <div className="space-y-2">
                  <Label htmlFor="name">Field Name</Label>
                  <Input
                    id="name"
                    value={f.state.value}
                    onChange={(e) => f.handleChange(e.target.value)}
                    placeholder="field_name"
                    className="font-mono"
                  />
                  <FormFieldError errors={f.state.meta.errors as string[]} />
                </div>
              )}
            />
            <form.Field
              name="label"
              validators={{
                onChange: ({ value }) => {
                  const result = labelSchema.safeParse(value);
                  return result.success
                    ? undefined
                    : result.error.issues[0]?.message;
                },
              }}
              children={(f) => (
                <div className="space-y-2">
                  <Label htmlFor="label">Label</Label>
                  <Input
                    id="label"
                    value={f.state.value}
                    onChange={(e) => f.handleChange(e.target.value)}
                    placeholder="Field Label"
                  />
                  <FormFieldError errors={f.state.meta.errors as string[]} />
                </div>
              )}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <form.Field
              name="type"
              children={(f) => (
                <div className="space-y-2">
                  <Label>Type</Label>
                  <Select
                    value={f.state.value}
                    onValueChange={(v) => f.handleChange(v)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {FIELD_TYPES.map((t) => (
                        <SelectItem
                          key={t}
                          value={t}
                        >
                          {t}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            />
            <form.Field
              name="optional"
              children={(f) => (
                <div className="space-y-2">
                  <Label>Optional</Label>
                  <div className="flex h-10 items-center">
                    <Switch
                      checked={f.state.value}
                      onCheckedChange={(c) => f.handleChange(c)}
                    />
                  </div>
                </div>
              )}
            />
          </div>

          <form.Subscribe
            selector={(s) => s.values.type}
            children={(type) =>
              type === "relation" && (
                <div className="bg-muted/50 border-border space-y-4 rounded-lg border p-4">
                  <h4 className="text-sm font-medium">
                    Relation Configuration
                  </h4>
                  <div className="grid grid-cols-2 gap-4">
                    <form.Field
                      name="relationType"
                      children={(f) => (
                        <div className="space-y-2">
                          <Label>Relation Type</Label>
                          <Select
                            value={f.state.value}
                            onValueChange={(v: RelationType) =>
                              f.handleChange(v)
                            }
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {RELATION_TYPES.map((rt) => (
                                <SelectItem
                                  key={rt.value}
                                  value={rt.value}
                                >
                                  {rt.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      )}
                    />
                    <form.Field
                      name="relationSchema"
                      children={(f) => (
                        <div className="space-y-2">
                          <Label>Target Schema</Label>
                          <Select
                            value={f.state.value}
                            onValueChange={(v) => f.handleChange(v)}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select schema" />
                            </SelectTrigger>
                            <SelectContent>
                              {targetSchemaOptions.map((s) => (
                                <SelectItem
                                  key={s}
                                  value={s}
                                >
                                  {s}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      )}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <form.Field
                      name="relationField"
                      children={(f) => (
                        <div className="space-y-2">
                          <Label>Target Field</Label>
                          <Input
                            value={f.state.value}
                            onChange={(e) => f.handleChange(e.target.value)}
                            placeholder="field_name"
                            className="font-mono"
                          />
                        </div>
                      )}
                    />
                    <form.Field
                      name="relationOwner"
                      children={(f) => (
                        <div className="space-y-2">
                          <Label>Owner</Label>
                          <div className="flex h-10 items-center">
                            <Switch
                              checked={f.state.value}
                              onCheckedChange={(c) => f.handleChange(c)}
                            />
                          </div>
                        </div>
                      )}
                    />
                  </div>
                </div>
              )
            }
          />

          <DialogFooter className="gap-2">
            {mode === "edit" && onDelete && (
              <Button
                type="button"
                variant="destructive"
                onClick={() => {
                  onDelete();
                  onOpenChange(false);
                }}
                className="mr-auto"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <form.Subscribe
              selector={(s) => [s.canSubmit, s.isSubmitting]}
              children={([canSubmit, isSubmitting]) => (
                <Button
                  type="submit"
                  disabled={!canSubmit || isSubmitting}
                >
                  {mode === "add" ? "Add Field" : "Save Changes"}
                </Button>
              )}
            />
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
