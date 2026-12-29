import {
  createLazyRoute,
  getRouteApi,
  useNavigate,
  useRouter,
} from "@tanstack/react-router";
import { useFastSchema } from "fastschema/react";
import { Fragment, useCallback, useMemo } from "react";

import {
  AlertError,
  shortenIfUuid,
  slugToTitle,
} from "@/components/fsui/fscommon";
import { PageHeaderMeta, useSetPageInfo } from "@/components/fsui/fslayout";
import {
  ContentDeleteAction,
  ContentForm as FsContentEditPage,
  ContentFormActions,
} from "@/components/fsui/fspage-content-form";
import { toPlainText } from "@/components/fsui/fspage-content-list/utils";

import { ConflictActor } from "../history/conflict-actor";
import { HistoryAction } from "../history/history-action";

const contentEditRouteId = "/privateRoute/content/$schemaName/edit" as const;
export const ContentEditPage = () => {
  const { fastschema } = useFastSchema();
  const { appConfig } = fastschema.state();
  const editContentRoute = getRouteApi(contentEditRouteId);
  const { schemaName, record, version, error } =
    editContentRoute.useLoaderData();
  const schemaLabel = slugToTitle(schemaName);
  const schemaDefinition = appConfig?.schemas.find(
    (s) => s.name === schemaName,
  );
  const recordId = record?.[schemaDefinition?.primary_field ?? "id"] as
    | string
    | number
    | undefined;
  const createdAt = record?.created_at as string | undefined;
  const updatedAt = record?.updated_at as string | undefined;
  const navigate = useNavigate();
  const router = useRouter();
  const labelField = schemaDefinition?.label_field ?? "id";
  const recordLabel = record?.[labelField] as string | undefined;
  const recordName = String(
    toPlainText(
      recordLabel,
      schemaDefinition?.fields.find(({ name }) => name === labelField)?.type,
    ) || shortenIfUuid(String(recordId)),
  );

  // The server may have changed the record further, and the page header shows
  // when it was updated.
  const reload = useCallback(
    () =>
      void router.invalidate({
        filter: (match) => match.routeId === contentEditRouteId,
      }),
    [router],
  );

  useSetPageInfo(
    // Memoized: the page info carries the action cluster, and rebuilding it on
    // every render would overwrite the save state the form pushes into the store.
    useMemo(
      () => ({
        title: `Edit ${schemaLabel}`,
        breadcrumbs: [
          { title: schemaLabel, href: "/content/" + schemaName },
          {
            // The name of the record, or its id the way the list shows it.
            title: recordName,
            href: `/content/${schemaName}/edit?id=${recordId}`,
          },
        ],
        metaItems: (
          <PageHeaderMeta
            id={recordId}
            createdAt={createdAt}
            updatedAt={updatedAt}
          />
        ),
        actions: (
          <ContentFormActions
            isEditing
            extraActions={
              recordId !== undefined && (
                <Fragment>
                  {schemaDefinition?.versions && (
                    <HistoryAction
                      schemaDef={schemaDefinition}
                      id={recordId}
                      onRestored={reload}
                    />
                  )}
                  <ContentDeleteAction
                    schemaName={schemaName}
                    id={recordId}
                    label={schemaLabel}
                    recordLabel={recordLabel}
                    onDeleted={() =>
                      navigate({
                        to: "/content/$schemaName",
                        params: { schemaName },
                        // Back must not lead to the record that is gone.
                        replace: true,
                      })
                    }
                  />
                </Fragment>
              )
            }
          />
        ),
        saveState: "saved" as const,
      }),
      [
        schemaLabel,
        schemaName,
        recordId,
        recordLabel,
        recordName,
        createdAt,
        updatedAt,
        navigate,
        schemaDefinition,
        reload,
      ],
    ),
  );

  if (error) {
    return <AlertError error={error} />;
  }

  if (!schemaDefinition) {
    return <AlertError error={new Error(`Schema ${schemaName} not found`)} />;
  }

  return (
    // Keyed on the record: moving between two records of the same schema only
    // changes a search param, and a kept-alive form would keep the previous
    // record's loaded values as the baseline that Discard restores.
    <FsContentEditPage
      key={String(recordId)}
      schemaDefinition={schemaDefinition}
      initialData={record}
      baseVersion={version}
      onSuccess={reload}
      onReload={reload}
      renderActor={(actor) => <ConflictActor actor={actor} />}
    />
  );
};

export const contentEditLazyRoute = createLazyRoute(contentEditRouteId)({
  component: ContentEditPage,
});
