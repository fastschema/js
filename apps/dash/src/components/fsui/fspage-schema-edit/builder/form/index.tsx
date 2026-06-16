import { useEffect, useState } from "react";

import {
  populateActiveFormViewSettings,
  schemaContentViews,
} from "@/components/fsui/fscommon";

import { useSchemaEditForm } from "../../context";

import { SchemaFormViewDnd } from "./dnd";

export const SchemaFormViewSettings = ({
  activeView,
}: {
  activeView?: string | null;
}) => {
  const [initialized, setInitialized] = useState(false);
  const form = useSchemaEditForm();
  const view =
    schemaContentViews.find((v) => v.id === activeView) ||
    schemaContentViews[0];

  useEffect(() => {
    const values = form.state.values;
    const { zones, needsUpdate } = populateActiveFormViewSettings(values);

    if (needsUpdate) {
      form.setFieldValue(`settings.form.views.${view.id}`, zones);
    }
    setInitialized(true);
  }, [view, form]);

  if (!initialized) {
    return null;
  }

  return (
    <SchemaFormViewDnd
      key={`${activeView}-${view.id}`}
      view={view}
    />
  );
};
