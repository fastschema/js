import { createLazyRoute, useNavigate } from "@tanstack/react-router";
import { schemaDefinitionDefaultValues } from "fastschema";
import { useFastSchema } from "fastschema/react";
import { useState } from "react";
import { toast } from "sonner";

import { PageHeaderMeta, useSetPageInfo } from "@/components/fsui/fslayout";
import { SchemaEditPage } from "@/components/fsui/fspage-schema-edit";

export const SchemaCreateRouteId = "/privateRoute/schemas/new";
export const SchemasCreatePage = () => {
  const { fastschema } = useFastSchema();
  const { appConfig } = fastschema.state();
  const navigate = useNavigate();
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const title = `Create Schema`;
  useSetPageInfo({
    title,
    hasUnsavedChanges,
    metaItems: (
      <PageHeaderMeta>
        <span>New schema</span>
        <span>Not saved yet</span>
      </PageHeaderMeta>
    ),
    breadcrumbs: [
      { title: "Schemas", href: "/schemas" },
      {
        title,
        href: `/schemas/create`,
      },
    ],
  });

  return (
    <SchemaEditPage
      initialDefinition={schemaDefinitionDefaultValues}
      getSchemas={() => appConfig?.schemas ?? []}
      onValuesChange={({ hasChanges }) => setHasUnsavedChanges(!!hasChanges)}
      onSaved={({ definition }) => {
        toast.success(`Schema ${definition.name} saved successfully`);
        setTimeout(() => {
          navigate({ to: `/schemas/edit?schema=${definition.name}` });
        }, 100);
      }}
    />
  );
};

export const schemaCreateLazyRoute = createLazyRoute(SchemaCreateRouteId)({
  component: SchemasCreatePage,
});
