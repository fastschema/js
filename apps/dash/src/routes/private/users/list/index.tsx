import { createRoute } from "@tanstack/react-router";

import { usersRoute } from "../index";

export const usersListRoute = createRoute({
  getParentRoute: () => usersRoute,
  path: "/",
}).lazy(() => import("./list").then((d) => d.usersListLazyRoute));
