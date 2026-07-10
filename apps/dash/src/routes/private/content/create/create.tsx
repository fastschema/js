import { createLazyRoute, getRouteApi } from "@tanstack/react-router";
import { useFastSchema } from "fastschema/react";
import { useMemo } from "react";

import { AlertError, titleCase } from "@/components/fsui/fscommon";
import { PageHeaderMeta, useSetPageInfo } from "@/components/fsui/fslayout";
import {
  ContentForm,
  ContentFormActions,
} from "@/components/fsui/fspage-content-form";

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

  useSetPageInfo(
    useMemo(
      () => ({
        title: `Create ${schemaLabel}`,
        breadcrumbs: [
          { title: schemaLabel, href: "/content/" + data.schemaName },
          {
            title: `Create ${schemaLabel}`,
            href: "/content/" + data.schemaName + "/create",
          },
        ],
        // There is no id and no timestamp yet, so the meta line says what the
        // record is instead of pretending to identify it.
        metaItems: (
          <PageHeaderMeta>
            <span>New {schemaLabel.toLowerCase()} record</span>
            <span>Not saved yet</span>
          </PageHeaderMeta>
        ),
        actions: <ContentFormActions />,
      }),
      [schemaLabel, data.schemaName],
    ),
  );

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
