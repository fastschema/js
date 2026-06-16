import { createLazyRoute, getRouteApi } from "@tanstack/react-router";
import { useFastSchema } from "fastschema/react";

import { AlertError, titleCase } from "@/components/fsui/fscommon";
import { useSetPageInfo } from "@/components/fsui/fslayout";
import { ContentForm as FsContentEditPage } from "@/components/fsui/fspage-content-form";

const contentEditRouteId = "/privateRoute/content/$schemaName/edit" as const;
export const ContentEditPage = () => {
  const { fastschema } = useFastSchema();
  const { appConfig } = fastschema.state();
  const editContentRoute = getRouteApi(contentEditRouteId);
  const { schemaName, record, error } = editContentRoute.useLoaderData();
  const schemaLabel = titleCase(schemaName);
  const schemaDefinition = appConfig?.schemas.find(
    (s) => s.name === schemaName,
  );

  useSetPageInfo({
    title: `Edit ${schemaLabel} ${record?.id}`,
    breadcrumbs: [
      { title: schemaLabel, href: "/content/" + schemaName },
      {
        title: `Edit ${schemaLabel} ${record?.id}`,
        href: `/content/${schemaName}/edit?id=${record?.id}`,
      },
    ],
  });

  if (error) {
    return <AlertError error={error} />;
  }

  if (!schemaDefinition) {
    return <AlertError error={new Error(`Schema ${schemaName} not found`)} />;
  }

  return (
    <FsContentEditPage
      schemaDefinition={schemaDefinition}
      initialData={record}
    />
  );
};

export const contentEditLazyRoute = createLazyRoute(contentEditRouteId)({
  component: ContentEditPage,
});
