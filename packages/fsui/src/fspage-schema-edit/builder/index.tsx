import { Fragment, useState } from "react";

import { Field, FieldError } from "@/components/ui/field";

import { useSchemaEditForm } from "../context";
import { SchemaEditField } from "../field";
import { SchemaFormViewSelector } from "../view-settings/form-view-selector";
import { SchemaListViewSelector } from "../view-settings/list-view-selector";

import { SchemaFormViewSettings } from "./form";
import { SchemaListViewSettings } from "./list";

import type { SchemaDefinition } from "fastschema";

export const SchemaEditContent = ({
  schemaDefinition: _schemaDefinition,
}: {
  schemaDefinition: SchemaDefinition;
}) => {
  const form = useSchemaEditForm();
  const [mode, setMode] = useState<"form" | "list">("form");

  return (
    <Fragment>
      <div className="mb-6 flex flex-col gap-5 sm:flex-row sm:gap-5">
        <SchemaFormViewSelector
          active={mode === "form"}
          onClick={() => setMode("form")}
        />
        <SchemaListViewSelector
          active={mode === "list"}
          onClick={() => setMode("list")}
        />
      </div>
      {/* Mount the fields array so that its onChange listeners are active */}
      <form.Field
        name="fields"
        mode="array"
        children={(f) => {
          const isInvalid = !f.state.meta.isValid;
          return (
            isInvalid && (
              <Field
                data-invalid={isInvalid}
                className="mb-5"
              >
                <FieldError errors={f.state.meta.errors} />
              </Field>
            )
          );
        }}
      />

      {mode === "form" && (
        <form.Subscribe
          selector={(state) => ({
            activeView: state.values?.settings?.form?.active_view,
          })}
          children={(selected) => (
            <Fragment key={selected?.activeView}>
              {/** Mount the selected view settings field so that its onChange listeners are active */}
              <form.Field name={`settings.form.views.${selected?.activeView}`}>
                {() => null}
              </form.Field>
              <SchemaFormViewSettings
                key={selected?.activeView}
                activeView={selected?.activeView}
              />
            </Fragment>
          )}
        />
      )}
      {mode === "list" && (
        <form.Subscribe
          selector={(state) => ({
            activeView: state.values?.settings?.list?.active_view,
          })}
          children={(selected) => (
            <Fragment key={selected?.activeView}>
              {/** Mount the selected view settings field so that its onChange listeners are active */}
              <form.Field name={`settings.list.views.${selected?.activeView}`}>
                {() => null}
              </form.Field>
              <SchemaListViewSettings
                key={selected?.activeView}
                activeView={selected?.activeView}
              />
            </Fragment>
          )}
        />
      )}

      <SchemaEditField schemaForm={form} />
    </Fragment>
  );
};
