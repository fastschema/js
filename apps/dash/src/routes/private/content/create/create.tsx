import {
  createLazyRoute,
  getRouteApi,
  useNavigate,
  useRouter,
} from "@tanstack/react-router";
import { useFastSchema } from "fastschema/react";
import { useMemo } from "react";

import { AlertError, slugToTitle } from "@/components/fsui/fscommon";
import { PageHeaderMeta, useSetPageInfo } from "@/components/fsui/fslayout";
import {
  ContentForm,
  ContentFormActions,
  markFormSaved,
} from "@/components/fsui/fspage-content-form";

import type { Entity } from "fastschema";

const contentCreateRouteId =
  "/privateRoute/content/$schemaName/create" as const;

export const ContentCreatePage = () => {
  const { fastschema } = useFastSchema();
  const { appConfig } = fastschema.state();
  const navigate = useNavigate();
  const router = useRouter();
  const createContentRoute = getRouteApi(contentCreateRouteId);
  const data = createContentRoute.useLoaderData();
  const schemaLabel = slugToTitle(data.schemaName);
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

  const pkField = schemaDefinition.primary_field || "id";
  // On success land on the new record's edit page instead of resetting the
  // form. Clear the dirty guard and navigate in the same synchronous tick: the
  // router reads the freshly cleared flag before React re-renders, so the
  // redirect is not seen as leaving an unsaved form. Yielding first (awaiting)
  // would let a field re-normalize its value and re-flag the form dirty before
  // the guard is checked. The list refresh can happen afterwards.
  const onSuccess = (record: Entity) => {
    const id = record[pkField] as string | number;
    markFormSaved();
    void navigate({
      to: "/content/$schemaName/edit",
      params: { schemaName: data.schemaName },
      search: { id },
    });
    void router.invalidate();
  };

  return (
    <ContentForm
      schemaDefinition={schemaDefinition}
      onSuccess={onSuccess}
    />
  );
};

export const contentCreateLazyRoute = createLazyRoute(contentCreateRouteId)({
  component: ContentCreatePage,
});
