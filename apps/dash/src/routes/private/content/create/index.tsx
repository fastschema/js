import { createRoute } from "@tanstack/react-router";

import { privateRoute } from "../../_private";

export const contentCreateRoute = createRoute({
  getParentRoute: () => privateRoute,
  path: "/content/$schemaName/create",
  staleTime: Infinity,
  preload: false,
  loaderDeps: ({ search }) => ({ search }),
  loader: async ({ params }) => {
    return {
      schemaName: params.schemaName,
    };
  },
}).lazy(() => import("./create").then((d) => d.contentCreateLazyRoute));
