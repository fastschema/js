import { createRoute } from "@tanstack/react-router";

import { filesRoute } from "..";

export const filesListRoute = createRoute({
  getParentRoute: () => filesRoute,
  path: "/",
  staleTime: Infinity,
  preload: false,
}).lazy(() => import("./list").then((d) => d.filesListLazyRoute));
