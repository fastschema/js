import { useForm, useStore } from "@tanstack/react-form";
import {
  fieldDefaultValues,
  fieldDefinitionSchema,
  logger,
  type schemaDefinitionSchema,
} from "fastschema";
import { Database, Menu, Palette, Settings } from "lucide-react";
import { useEffect } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { TabDialog } from "@/components/fsui/fscommon/tab-dialog";

import { editingFieldStore } from "../store";

import { SchemaEditFieldAdvance } from "./advance";
import { SchemaEditFieldDatabase } from "./database";
import { FieldRendererSettings } from "./field-renderer-settings";
import { SchemaEditFieldGeneral } from "./general";
import { useSaveField } from "./hooks";

import type { UseFormReturnOnChangeType } from "@/components/fsui/fsform/fsform";

export const SchemaEditField = ({
  schemaForm,
}: {
  schemaForm: UseFormReturnOnChangeType<typeof schemaDefinitionSchema>;
}) => {
  const editingField = useStore(editingFieldStore, (s) => s);

  const saveField = useSaveField({ editingField, schemaForm });
  const form = useForm({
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
            onClick={() => {
              const fieldNameValue = form.getFieldValue("name");
              if (!fieldNameValue?.trim()) {
                toast.error("Field name is required.");
                return;
              }

              form.handleSubmit();
            }}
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

