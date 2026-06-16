import { createRoute } from "@tanstack/react-router";

import { privateRoute } from "../_private";

export const indexRoute = createRoute({
  getParentRoute: () => privateRoute,
  path: "/",
}).lazy(() => import("./index.lazy").then((d) => d.indexLazyRoute));
