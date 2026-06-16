import { createRoute } from "@tanstack/react-router";

import { privateRoute } from "../../_private";

export const contentListRoute = createRoute({
  getParentRoute: () => privateRoute,
  path: "/content/$schemaName",
  staleTime: Infinity,
  preload: false,
  // loaderDeps: ({ search }) => ({ search }),
  // validateSearch: (
  //   search: Record<string, unknown>,
  // ): {
  //   page?: number;
  //   limit?: number;
  // } => {
  //   const page = Number(search?.page);
  //   const limit = Number(search?.limit);
  //   return {
  //     page: Number.isNaN(page) ? undefined : page,
  //     limit: Number.isNaN(limit) ? undefined : limit,
  //   };
  // },
  loader: async ({
    // parentMatchPromise,
    // context,
    params: { schemaName },
    // deps,
  }) => {
    return {
      schemaName,
    };

    // await parentMatchPromise;
    // const { fastschema } = context;
    // const { page, limit } = deps.search;
    // const schema = fastschema.schema(schemaName);

    // if (!schema) {
    //   return {
    //     schemaName,
    //     error: new Error(`Schema not found: ${schemaName}`),
    //   };
    // }

    // const select = [];
    // const selectOptions: Record<string, unknown> = {};
    // const definition = schema.definition();
    // for (const field of definition.fields) {
    //   const relationInfo = fastschema.relationFieldInfo(field);
    //   if (relationInfo) {
    //     select.push(
    //       ...(field.type === "file"
    //         ? [field.name]
    //         : [
    //             `${field.name}.${relationInfo.primaryField}`,
    //             `${field.name}.${relationInfo.labelField}`,
    //           ]),
    //     );
    //     selectOptions[field.name] = {
    //       limit: 3,
    //     };
    //   }
    // }

    // return {
    //   schemaName,
    //   result: await schema?.get({
    //     page,
    //     limit,
    //     select: select.join(","),
    //     selectOptions,
    //   }),
    // };
  },
}).lazy(() => import("./list").then((d) => d.contentListLazyRoute));
