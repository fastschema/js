import { createRoute } from "@tanstack/react-router";

import { privateRoute } from "../_private";

export const apiKeysRoute = createRoute({
  getParentRoute: () => privateRoute,
  path: "/api-keys",
}).lazy(() => import("./api-keys.lazy").then((d) => d.apiKeysLazyRoute));
