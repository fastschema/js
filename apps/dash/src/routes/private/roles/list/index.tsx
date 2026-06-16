import { createRoute } from "@tanstack/react-router";

import { rolesRoute } from "../index";

export const rolesListRoute = createRoute({
  getParentRoute: () => rolesRoute,
  path: "/",
}).lazy(() => import("./list").then((d) => d.rolesListLazyRoute));
