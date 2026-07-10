import { createLazyRoute, getRouteApi } from "@tanstack/react-router";
import { useFastSchema } from "fastschema/react";
import { toast } from "sonner";

import { AlertError, slugToTitle } from "@/components/fsui/fscommon";
import {
  PageHeaderMeta,
  setPageInfo,
  useSetPageInfo,
} from "@/components/fsui/fslayout";
import { SchemaEditPage } from "@/components/fsui/fspage-schema-edit";

export const SchemaEditRouteId = "/privateRoute/schemas/edit";
export const SchemasEditPage = () => {
  const { fastschema } = useFastSchema();
  const { appConfig } = fastschema.state();
  const schemaName = getRouteApi(SchemaEditRouteId).useSearch().schema;
  const schemaDefinition = appConfig?.schemas.find(
    (s) => s.name === schemaName,
  );
  const title = `Edit Schema ${slugToTitle(schemaName)}`;
  const fieldCount = schemaDefinition?.fields.length ?? 0;
  const pageInfo = {
    title,
    metaItems: (
      <PageHeaderMeta>
        <span>{schemaName}</span>
        <span>
          {fieldCount} {fieldCount === 1 ? "field" : "fields"}
        </span>
      </PageHeaderMeta>
    ),
    breadcrumbs: [
      { title: "Schemas", href: "/schemas" },
      {
        title,
        href: `/schemas/edit?schema=${schemaName}`,
      },
    ],
  };
  useSetPageInfo(pageInfo);

  if (!schemaDefinition) {
    return <AlertError error={new Error(`Schema ${schemaName} not found`)} />;
  }

  return (
    <SchemaEditPage
      initialDefinition={schemaDefinition}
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
      }}
    />
  );
};

export const schemaEditLazyRoute = createLazyRoute(SchemaEditRouteId)({
  component: SchemasEditPage,
});
