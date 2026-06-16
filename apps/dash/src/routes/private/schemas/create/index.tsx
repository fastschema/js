import { createRoute } from "@tanstack/react-router";

import { schemasRoute } from "..";

export const schemaCreateRoute = createRoute({
  getParentRoute: () => schemasRoute,
  path: "/new",
}).lazy(() => import("./create").then((d) => d.schemaCreateLazyRoute));
