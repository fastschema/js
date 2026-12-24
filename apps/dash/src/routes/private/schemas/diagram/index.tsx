import { createRoute } from "@tanstack/react-router";

import { schemasRoute } from "..";

export const schemasDiagramRoute = createRoute({
  getParentRoute: () => schemasRoute,
  path: "/diagram",
}).lazy(() => import("./diagram").then((d) => d.schemasDiagramLazyRoute));
