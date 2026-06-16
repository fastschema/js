import { createRoute } from "@tanstack/react-router";

import { schemasRoute } from "..";

export const schemasListRoute = createRoute({
  getParentRoute: () => schemasRoute,
  path: "/",
}).lazy(() => import("./list").then((d) => d.schemasListLazyRoute));
