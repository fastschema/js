import { createRoute } from "@tanstack/react-router";

import { privateRoute } from "../../_private";

export const contentListRoute = createRoute({
  getParentRoute: () => privateRoute,
  path: "/content/$schemaName",
  staleTime: Infinity,
  preload: false,
  loader: async ({ params: { schemaName } }) => {
    return {
      schemaName,
    };
  },
}).lazy(() => import("./list").then((d) => d.contentListLazyRoute));
