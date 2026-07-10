import { createLazyRoute, useNavigate } from "@tanstack/react-router";
import { schemaDefinitionDefaultValues } from "fastschema";
import { useFastSchema } from "fastschema/react";
import { toast } from "sonner";

import {
  PageHeaderMeta,
  setPageInfo,
  useSetPageInfo,
} from "@/components/fsui/fslayout";
import { SchemaEditPage } from "@/components/fsui/fspage-schema-edit";

export const SchemaCreateRouteId = "/privateRoute/schemas/new";
export const SchemasCreatePage = () => {
  const { fastschema } = useFastSchema();
  const { appConfig } = fastschema.state();
  const navigate = useNavigate();
  const title = `Create Schema`;
  const pageInfo = {
    title,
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
  };
  useSetPageInfo(pageInfo);

  return (
    <SchemaEditPage
      initialDefinition={schemaDefinitionDefaultValues}
      getSchemas={() => appConfig?.schemas ?? []}
      onValuesChange={({ hasChanges }) => {
        setPageInfo({
          ...pageInfo,
          hasUnsavedChanges: hasChanges,
        });
      }}
      onSaved={({ definition }) => {
        setPageInfo({ ...pageInfo, hasUnsavedChanges: false });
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
