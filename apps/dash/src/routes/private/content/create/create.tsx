import { createLazyRoute, getRouteApi } from "@tanstack/react-router";
import { useFastSchema } from "fastschema/react";

import { AlertError, titleCase } from "@/components/fsui/fscommon";
import { useSetPageInfo } from "@/components/fsui/fslayout";
import { ContentForm } from "@/components/fsui/fspage-content-form";

const contentCreateRouteId =
  "/privateRoute/content/$schemaName/create" as const;

export const ContentCreatePage = () => {
  const { fastschema } = useFastSchema();
  const { appConfig } = fastschema.state();
  const createContentRoute = getRouteApi(contentCreateRouteId);
  const data = createContentRoute.useLoaderData();
  const schemaLabel = titleCase(data.schemaName);
  const schemaDefinition = appConfig?.schemas.find(
    (s) => s.name === data.schemaName,
  );

  useSetPageInfo({
    title: `Create ${schemaLabel}`,
    breadcrumbs: [
      { title: schemaLabel, href: "/content/" + data.schemaName },
      {
        title: `Create ${schemaLabel}`,
        href: "/content/" + data.schemaName + "/create",
      },
    ],
  });

  if (!schemaDefinition) {
    return (
      <AlertError error={new Error(`Schema ${data.schemaName} not found`)} />
    );
  }

  return <ContentForm schemaDefinition={schemaDefinition} />;
};

export const contentCreateLazyRoute = createLazyRoute(contentCreateRouteId)({
  component: ContentCreatePage,
});
