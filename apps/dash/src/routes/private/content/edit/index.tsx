import { createRoute } from "@tanstack/react-router";
import { z } from "zod";

import { privateRoute } from "../../_private";

import { ContentEditError } from "./edit-error";

const contentEditSearchParamsSchema = z.object({
  id: z.union([z.string(), z.number()]),
});

export type ContentEditSearchParams = z.infer<
  typeof contentEditSearchParamsSchema
>;

export const contentEditRoute = createRoute({
  getParentRoute: () => privateRoute,
  path: "/content/$schemaName/edit",
  // Always edit the record as it is on the server now. A cached copy would show
  // old values, also right after the user's own save.
  staleTime: 0,
  gcTime: 0,
  preload: false,
  validateSearch: (search) => contentEditSearchParamsSchema.parse(search),
  loaderDeps: ({ search }) => ({ search }),
  // Not part of the lazy route, which is not loaded when the loader fails.
  errorComponent: ContentEditError,
  loader: async ({ parentMatchPromise, context, params, deps }) => {
    await parentMatchPromise;
    const { fastschema } = context;
    const { schemaName } = params;
    const { id } = deps.search;
    const schema = fastschema.schema(schemaName, { strict: true });

    if (!schema) {
      return {
        schemaName,
        error: new Error(`Schema not found: ${schemaName}`),
      };
    }

    const { record, version } = await schema.getWithVersion(id, {
      loadRelations: false,
    });

    if (!record) {
      return {
        schemaName,
        error: new Error(
          `Record with id ${id} not found in schema ${schemaName}`,
        ),
      };
    }

    return {
      schemaName: params.schemaName,
      record,
      version,
    };
  },
}).lazy(() => import("./edit").then((d) => d.contentEditLazyRoute));
