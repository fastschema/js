import { useForm, useStore } from "@tanstack/react-form";
import { dequal as deepEqual } from "dequal/lite";
import { useEffect, useRef } from "react";
import {
  logger,
  schemaDefinitionSchema,
  type RenameItem,
  type SchemaDefinition,
  type Schema,
  type ZoneFieldSettings,
} from "fastschema";
import { useFastSchema } from "fastschema/react";
import { toast } from "sonner";

import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { ensureSchemaDefinition, mapEntries } from "@/components/fsui/fscommon";

import { SchemaEditContent } from "./builder";
import { SchemaEditContext } from "./context";
import { SchemaEditHeader } from "./header";
import { labelAutoPickedStore } from "./store";

/**
 * Cleans up settings by removing references to non-existing fields.
 * This ensures form/list view settings only contain fields that exist in the schema.
 */
const cleanupSchemaSettings = (
  definition: SchemaDefinition,
): SchemaDefinition => {
  const existingFieldNames = new Set(definition.fields.map((f) => f.name));

  // Drop primary/label pointers to fields that no longer exist, otherwise the
  // server-side validation hard-fails on save. Empty primary falls back to `id`.
  if (
    definition.primary_field &&
    !existingFieldNames.has(definition.primary_field)
  ) {
    definition.primary_field = "";
  }
  if (
    definition.label_field &&
    !existingFieldNames.has(definition.label_field)
  ) {
    definition.label_field = "";
  }

  // The excluded fields follow a rename. The server refuses names without a field.
  if (definition.versions?.exclude) {
    definition.versions.exclude = definition.versions.exclude.flatMap(
      (name) => {
        const field = definition.fields.find(
          (f) => (f.server_name || f.name) === name,
        );
        return field ? [field.name] : [];
      },
    );
  }

  // Clean up form view settings - remove zone items for non-existing fields
  if (definition.settings?.form?.views) {
    definition.settings.form.views = mapEntries(
      definition.settings.form.views,
      (viewId, zones) => [
        viewId,
        mapEntries(zones || {}, (zoneId, items) => [
          zoneId,
          ((items || []) as ZoneFieldSettings[]).filter((item) =>
            existingFieldNames.has(item.field),
          ),
        ]),
      ],
    );
  }

  // Clean up list view settings - remove entries for non-existing fields
  if (definition.settings?.list?.views) {
    definition.settings.list.views = mapEntries(
      definition.settings.list.views,
      (viewId, fields) => [
        viewId,
        (fields || []).filter((f) => existingFieldNames.has(f.field)),
      ],
    );
  }

  return definition;
};

/** The definition with all settings the editor needs. The given one is not changed. */
const prepareDefinition = (definition: SchemaDefinition) =>
  cleanupSchemaSettings(ensureSchemaDefinition(structuredClone(definition)));

/**
 * Describes the first problem of a schema that cannot be saved, naming the
 * field it belongs to.
 */
const describeInvalidSchema = (definition: SchemaDefinition): string => {
  const issue = schemaDefinitionSchema.safeParse(definition).error?.issues[0];
  if (!issue) return "The schema is not valid.";

  const [root, index] = issue.path;
  const field =
    root === "fields" && typeof index === "number"
      ? definition.fields[index]
      : undefined;
  return field ? `Field "${field.name}": ${issue.message}` : issue.message;
};

/** The mistakes in the fields that the server found, or its message. */
const describeSaveError = (error: unknown): string => {
  const { message, data } = error as Error & {
    data?: { field_errors?: { field?: string; message: string }[] };
  };
  return Array.isArray(data?.field_errors) && data.field_errors.length > 0
    ? data.field_errors
        .map((e) => (e.field ? `Field "${e.field}": ${e.message}` : e.message))
        .join(". ")
    : message;
};

export const SchemaEditPage = ({
  initialDefinition,
  getSchemas,
  onValuesChange,
  onSaved,
}: {
  initialDefinition: SchemaDefinition;
  getSchemas: () => SchemaDefinition[];
  onValuesChange?: (props: {
    values: SchemaDefinition;
    hasChanges?: boolean;
  }) => void;
  onSaved?: (props: { definition: SchemaDefinition; schema: Schema }) => void;
}) => {
  const { fastschema } = useFastSchema();
  // The definition the server has, as far as this page knows. A ref, because the
  // form needs the new one in the same step in which it is reset.
  const saved = useRef<SchemaDefinition>(null as never);
  saved.current ??= prepareDefinition(initialDefinition);

  // Reset the transient auto-pick flag when (re)loading a schema so existing
  // label choices are respected and never auto-overridden.
  useEffect(() => {
    labelAutoPickedStore.setState(false);
  }, [initialDefinition.name]);

  const onSubmit = async ({
    value: rawDefinition,
    formApi,
  }: {
    value: SchemaDefinition;
    formApi: { reset: (values: SchemaDefinition) => void };
  }) => {
    const definition = cleanupSchemaSettings(structuredClone(rawDefinition));
    const name = saved.current.name;
    const rename_fields: RenameItem[] = definition.fields
      .filter((f) => f.server_name && f.name !== f.server_name)
      .map((f) => ({ from: f.server_name as string, to: f.name }));

    try {
      const schema = name
        ? await fastschema.schemas().update(name, {
            schema: definition,
            rename_fields,
          })
        : await fastschema.schemas().create(definition);
      // Go on from the stored definition. The field names are the server's names
      // now, so the next save does not send the same renames again.
      saved.current = prepareDefinition(schema.definition());
      formApi.reset(saved.current);
      onSaved?.({ definition, schema });
    } catch (error) {
      logger.error("Failed to save schema", error);
      toast.error("Failed to save schema: " + describeSaveError(error));
    }
  };

  const form = useForm({
    onSubmit,
    defaultValues: saved.current,
    validators: { onChange: schemaDefinitionSchema },
    // Fields are changed with setFieldValue, which does not validate the form
    // again. Always validate on submit instead of trusting the last result, and
    // say why the schema is not saved.
    canSubmitWhenInvalid: true,
    onSubmitInvalid: ({ value }) => {
      toast.error("Schema not saved: " + describeInvalidSchema(value));
    },
  });

  // From the store, not from a form listener: the listener is only called for
  // values that have a mounted field.
  const values = useStore(form.store, (state) => state.values);
  const hasChanges = !deepEqual(saved.current, values);
  useEffect(() => {
    onValuesChange?.({ values, hasChanges });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [values, hasChanges]);

  return (
    <SchemaEditContext.Provider
      value={{ form, schemaDefinition: saved.current, getSchemas }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          form.handleSubmit();
        }}
      >
        {/* Structural container only: keep it transparent so the editor sits
            flat on the page background. A surface fill would read as a lifted
            panel in dark mode (where card is lighter than background) while
            staying invisible in light mode, producing inconsistent depth. */}
        <Card className="gap-3 border-0 bg-transparent p-0 px-1 pt-0 shadow-none">
          <CardHeader className="mt-0 space-y-0 p-0">
            <SchemaEditHeader schemaDefinition={saved.current} />
          </CardHeader>
          <CardContent className="p-0">
            <SchemaEditContent schemaDefinition={saved.current} />
          </CardContent>
        </Card>
      </form>
    </SchemaEditContext.Provider>
  );
};
