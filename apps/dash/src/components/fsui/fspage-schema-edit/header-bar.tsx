import { useStore } from "@tanstack/react-form";
import { primaryFieldTypes, type FieldDefinition } from "fastschema";
import { KeyRound, Save, Star } from "lucide-react";
import { useState, type ComponentType } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

import { useSavedDefinition, useSchemaEditForm } from "./context";
import { InlineFieldEditor } from "./inline-field-editor";
import { labelAutoPickedStore } from "./store";
import { VersionsSetting } from "./versions-setting";

// Radix Select forbids an empty-string item value; this sentinel maps to "".
const NONE_VALUE = "__none__";

// Shared chip look so every header control (timestamps, namespace, label, PK)
// reads as the same class of element. bg-card + shadow lifts the toolbar so it
// reads as a distinct, tappable band rather than washed-out text.
const chipClass =
  "inline-flex h-8 items-center gap-1.5 rounded-md border bg-card px-2 text-sm shadow-xs";

const filterPrimary = (fields: FieldDefinition[]) =>
  fields.filter((f) =>
    (primaryFieldTypes as readonly string[]).includes(f.type),
  );
const filterLabel = (fields: FieldDefinition[]) =>
  fields.filter((f) => f.type !== "relation");

const ChipSelect = ({
  fieldName,
  prefix,
  icon: Icon,
  noneLabel,
  filter,
  accent,
}: {
  fieldName: "primary_field" | "label_field";
  prefix: string;
  icon: ComponentType<{ className?: string }>;
  noneLabel: string;
  filter: (fields: FieldDefinition[]) => FieldDefinition[];
  accent?: string;
}) => {
  const form = useSchemaEditForm();
  // Subscribe to `fields` so the options (and the selected value's matching
  // item) refresh when a field is added or removed; a plain getFieldValue read
  // would leave the dropdown stale and hide a just-auto-picked label.
  const fields = useStore(form.store, (state) => state.values.fields) || [];
  const [open, setOpen] = useState(false);
  return (
    <form.Field
      name={fieldName}
      children={(field) => {
        return (
          <Select
            name={field.name}
            open={open}
            onOpenChange={setOpen}
            value={field.state.value || NONE_VALUE}
            onValueChange={(value) => {
              // Radix also emits onValueChange when it reconciles a controlled
              // value set programmatically (e.g. an auto-picked label), which
              // would wrongly overwrite it. Only honor changes made while the
              // dropdown is open, i.e. real user selections.
              if (!open) return;
              field.handleChange(value === NONE_VALUE ? "" : value);
              if (fieldName === "label_field") {
                labelAutoPickedStore.setState(false);
              }
            }}
          >
            <SelectTrigger
              size="sm"
              aria-label={prefix}
              className={cn(chipClass, "cursor-pointer gap-1.5", accent)}
            >
              <Icon className="size-3.5" />
              <span className="text-muted-foreground">{prefix}</span>
              <SelectValue placeholder={noneLabel} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem
                value={NONE_VALUE}
                className="cursor-pointer"
              >
                {noneLabel}
              </SelectItem>
              {filter(fields).map((f) => (
                <SelectItem
                  key={f.name}
                  value={f.name}
                  className="cursor-pointer"
                >
                  {f.label || f.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
      }}
    />
  );
};

export const SchemaEditHeaderBar = () => {
  const form = useSchemaEditForm();
  const saved = useSavedDefinition();
  const canHaveVersions =
    !!saved.versions || !(saved.is_system_schema || saved.is_junction_schema);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <InlineFieldEditor
            fieldName="name"
            prefix="Schema"
            ariaLabel="schema name"
            placeholder="blog, category, product..."
            emptyText="No Name"
            variant="title"
          />
          <form.Subscribe
            selector={(state) => state.values.is_system_schema}
            children={(isSystem) => (isSystem ? <Badge>System</Badge> : null)}
          />
        </div>
        <form.Subscribe
          selector={(state) => state.isDirty}
          children={(isDirty) => (
            <Button
              type="submit"
              size="sm"
              disabled={!isDirty}
              className="cursor-pointer disabled:cursor-not-allowed"
            >
              <Save className="mr-1 size-3" />
              Save
            </Button>
          )}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <InlineFieldEditor
          fieldName="namespace"
          prefix="namespace"
          ariaLabel="namespace"
          placeholder="blogs, categories, products..."
          emptyText="none"
          variant="chip"
        />

        <ChipSelect
          fieldName="label_field"
          prefix="Label"
          icon={Star}
          noneLabel="None"
          filter={filterLabel}
        />
        <ChipSelect
          fieldName="primary_field"
          prefix="Primary key"
          icon={KeyRound}
          noneLabel="id"
          filter={filterPrimary}
        />

        <form.Field
          name="disable_timestamp"
          children={(field) => {
            const enabled = !field.state.value;
            return (
              <label className={cn(chipClass, "cursor-pointer gap-2")}>
                <span
                  className={cn(
                    !enabled && "text-muted-foreground line-through",
                  )}
                >
                  Timestamps
                </span>
                <Switch
                  checked={enabled}
                  onCheckedChange={(checked) => field.handleChange(!checked)}
                  aria-label="Timestamps"
                  className="cursor-pointer"
                />
              </label>
            );
          }}
        />
        {canHaveVersions && <VersionsSetting className={chipClass} />}
      </div>
    </div>
  );
};
