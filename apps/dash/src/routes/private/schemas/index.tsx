import { createRoute, Outlet } from "@tanstack/react-router";

import { privateRoute } from "@/routes/private/_private";

export const schemasRoute = createRoute({
  getParentRoute: () => privateRoute,
  path: "/schemas",
  component: Outlet,
});
