import { createRoute } from "@tanstack/react-router";

import { rolesRoute } from "../index";

export const rolesCreateRoute = createRoute({
  getParentRoute: () => rolesRoute,
  path: "/create",
}).lazy(() => import("./create").then((d) => d.rolesCreateLazyRoute));
