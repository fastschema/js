import { useForm, useStore } from "@tanstack/react-form";
import {
  fieldDefaultValues,
  fieldDefinitionSchema,
  logger,
  type schemaDefinitionSchema,
} from "fastschema";
import { Database, Menu, Palette, Settings } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { TabDialog } from "@/components/fsui/fscommon/tab-dialog";

import { editingFieldStore } from "../store";

import { SchemaEditFieldAdvance } from "./advance";
import { SchemaEditFieldDatabase } from "./database";
import { FieldRendererSettings } from "./field-renderer-settings";
import { SchemaEditFieldGeneral } from "./general";
import { useSaveField } from "./hooks";

import type { UseFormReturnOnChangeType } from "@/components/fsui/fsform/fsform";

/** The tab that shows the field with this name. */
const tabOf = (name: string) => {
  if (/^(unique|optional|sortable|filterable|default|size|db)\b/.test(name)) {
    return "Data";
  }
  return /^(setter|getter)$/.test(name) ? "Advanced" : "General";
};

export const SchemaEditField = ({
  schemaForm,
}: {
  schemaForm: UseFormReturnOnChangeType<typeof schemaDefinitionSchema>;
}) => {
  const editingField = useStore(editingFieldStore, (s) => s);

  const saveField = useSaveField({ editingField, schemaForm });
  const [requestedTab, setRequestedTab] = useState<{ name: string }>();
  const form = useForm({
    // Validate again on every Save, and show the first error also when it is in
    // another tab.
    canSubmitWhenInvalid: true,
    onSubmitInvalid: ({ formApi }) => {
      const names = Object.keys(formApi.state.errors[0] ?? {});
      if (names.length === 0) return;
      setRequestedTab({ name: tabOf(names[0]) });
      for (const name of names) {
        formApi.setFieldMeta(name as never, (meta) => ({
          ...meta,
          isTouched: true,
        }));
      }
    },
    onSubmit: ({ value }) => {
      try {
        saveField(value);
      } catch (error) {
        logger.error("Failed to update field", error);
      }
    },
    defaultValues: editingField?.field ?? fieldDefaultValues,
    validators: {
      onChange: fieldDefinitionSchema,
    },
    // listeners: {
    //   onChange: (state) => {
    //     logger.info("Field form changed", state.formApi.store.state.values);
    //   },
    // },
  });

  useEffect(() => {
    form.reset(editingField?.field ?? fieldDefaultValues);
  }, [form, editingField?.field]);

  if (!editingField?.field) {
    return null;
  }

  return (
    <TabDialog
      requestedTab={requestedTab}
      open={!!editingField?.field}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          editingFieldStore.setState(undefined);
        }
      }}
      title={
        editingField?.field?.name
          ? `Edit Field: ${editingField.field.name}`
          : "Add New Field"
      }
      description="Configure the field settings below."
      actions={{
        right: (
          <Button
            type="button"
            size="sm"
            className="cursor-pointer"
            onClick={() => form.handleSubmit()}
          >
            Save
          </Button>
        ),
      }}
      tabs={[
        {
          name: "General",
          icon: Menu,
          Component: () => <SchemaEditFieldGeneral form={form} />,
        },
        {
          name: "Data",
          icon: Database,
          Component: () => <SchemaEditFieldDatabase form={form} />,
        },
        {
          name: "Renderer",
          icon: Palette,
          Component: () => (
            <FieldRendererSettings
              schemaForm={schemaForm}
              fieldForm={form}
            />
          ),
        },
        {
          name: "Advanced",
          icon: Settings,
          Component: () => <SchemaEditFieldAdvance form={form} />,
        },
      ]}
    />
  );
};

