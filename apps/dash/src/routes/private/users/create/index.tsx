import { createRoute } from "@tanstack/react-router";

import { usersRoute } from "../index";

export const usersCreateRoute = createRoute({
  getParentRoute: () => usersRoute,
  path: "/create",
}).lazy(() => import("./create").then((d) => d.usersCreateLazyRoute));
