import { useStore } from "@tanstack/react-form";
import { FIELD_NAME_REGEX } from "fastschema";
import { Check, Pencil, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { slugToTitle } from "@/components/fsui/fscommon";
import { ButtonTooltip } from "@/components/fsui/fscommon/button-tooltip";
import { PopConfirm } from "@/components/fsui/fscommon/pop-confirm";

import { useSchemaEditForm } from "../../context";
import { useSaveField } from "../../field/hooks";
import { FieldIconChip, SystemTag, TypeBadge } from "../../icon-chip";
import { editingFieldStore, newFieldStore } from "../../store";

import type { FieldDefinition } from "fastschema";

export const SchemaFieldRow = ({
  field,
  onRemove,
}: {
  field: FieldDefinition;
  onRemove: () => void;
}) => {
  const isSystem = field.is_system_field;
  const form = useSchemaEditForm();
  const saveField = useSaveField({ editingField: { field }, schemaForm: form });
  const justAdded = useStore(newFieldStore, (s) => s === field.name);

  const [editing, setEditing] = useState(false);
  const [nameDraft, setNameDraft] = useState(field.name);
  const [labelDraft, setLabelDraft] = useState(field.label || "");
  const [isOwnLabel, setIsOwnLabel] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const labelRef = useRef<HTMLInputElement>(null);

  const otherNames = useStore(form.store, (s) =>
    s.values.fields.filter((f) => f.name !== field.name).map((f) => f.name),
  );

  const start = (focus: "name" | "label") => {
    setNameDraft(field.name);
    setLabelDraft(field.label || "");
    setIsOwnLabel(
      Boolean(field.label) && field.label !== slugToTitle(field.name),
    );
    setEditing(true);
    requestAnimationFrame(() => {
      const el = focus === "name" ? nameRef.current : labelRef.current;
      el?.focus();
      el?.select();
    });
  };

  // Auto-open the editor (focused on the name) right after a palette append.
  useEffect(() => {
    if (justAdded && !isSystem) {
      newFieldStore.setState(undefined);
      start("name");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [justAdded]);

  const nameError =
    !nameDraft.trim() || !FIELD_NAME_REGEX.test(nameDraft.trim())
      ? "Use letters, numbers or underscore; must start with a letter or underscore."
      : otherNames.includes(nameDraft.trim())
        ? "A field with this name already exists."
        : null;

  // The label follows the name until somebody writes a label of their own.
  const labelFor = (name: string) =>
    isOwnLabel && labelDraft.trim() ? labelDraft.trim() : slugToTitle(name);

  const cancel = () => setEditing(false);
  const commit = () => {
    if (nameError) return;
    setEditing(false);
    const name = nameDraft.trim();
    const label = labelFor(name);
    if (name !== field.name || label !== (field.label || "")) {
      saveField({ ...field, name, label });
    }
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      commit();
    } else if (e.key === "Escape") {
      e.preventDefault();
      cancel();
    }
  };

  if (editing) {
    return (
      <div className="bg-card flex h-12 items-center gap-2 rounded-lg border px-3">
        <FieldIconChip field={field} />
        <Input
          ref={nameRef}
          value={nameDraft}
          onChange={(e) => {
            setNameDraft(e.target.value);
            if (!isOwnLabel) setLabelDraft(slugToTitle(e.target.value.trim()));
          }}
          onKeyDown={onKeyDown}
          placeholder="field_name"
          aria-label="Field name"
          aria-invalid={Boolean(nameError)}
          className={cn(
            "h-8 min-w-0 flex-1 font-mono text-xs sm:w-44 sm:flex-none",
            nameError && "border-destructive",
          )}
        />
        <Input
          ref={labelRef}
          value={labelDraft}
          onChange={(e) => {
            setLabelDraft(e.target.value);
            setIsOwnLabel(true);
          }}
          onKeyDown={onKeyDown}
          placeholder="Display label"
          aria-label="Field label"
          className="h-8 min-w-0 flex-1"
        />
        <ButtonTooltip
          size="icon"
          type="button"
          variant="ghost"
          className="size-8 cursor-pointer disabled:cursor-not-allowed"
          disabled={Boolean(nameError)}
          tooltip={nameError ?? "Save"}
          aria-label="Save field"
          disabledTooltip={nameError ?? "Save"}
          onClick={commit}
        >
          <Check className="size-4" />
        </ButtonTooltip>
        <Button
          size="icon"
          type="button"
          variant="ghost"
          className="size-8 cursor-pointer"
          aria-label="Cancel"
          onClick={cancel}
        >
          <X className="size-4" />
        </Button>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "bg-card flex h-12 items-center gap-3 rounded-lg border px-3",
        isSystem && "bg-muted/40",
      )}
    >
      <FieldIconChip
        field={field}
        muted={isSystem}
      />
      <button
        type="button"
        disabled={isSystem}
        onClick={() => start("label")}
        className={cn(
          "min-w-0 flex-1 truncate text-left text-sm",
          isSystem
            ? "text-muted-foreground cursor-default"
            : "cursor-text hover:underline",
        )}
      >
        {field.label || field.name}
      </button>

      <TypeBadge type={field.type} />

      {isSystem ? (
        <SystemTag />
      ) : (
        <div className="flex items-center gap-0.5">
          <ButtonTooltip
            size="icon"
            type="button"
            variant="ghost"
            className="size-8 cursor-pointer"
            tooltip="Field settings"
            aria-label={`Settings of field ${field.label || field.name}`}
            onClick={() => editingFieldStore.setState({ field })}
          >
            <Pencil className="size-4" />
          </ButtonTooltip>
          <PopConfirm
            onConfirm={onRemove}
            confirmLabel="Delete field"
            description="The field is removed when you save the schema."
          >
            <ButtonTooltip
              size="icon"
              type="button"
              variant="ghost"
              className="text-muted-foreground hover:text-destructive size-8 cursor-pointer"
              tooltip="Delete field"
              aria-label={`Delete field ${field.label || field.name}`}
            >
              <Trash2 className="size-4" />
            </ButtonTooltip>
          </PopConfirm>
        </div>
      )}
    </div>
  );
};
