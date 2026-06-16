import { createRoute, Outlet } from "@tanstack/react-router";

import { privateRoute } from "@/routes/private/_private";

export const filesRoute = createRoute({
  getParentRoute: () => privateRoute,
  path: "/files",
  component: Outlet,
});
