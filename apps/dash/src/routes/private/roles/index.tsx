import { createRoute, Outlet } from "@tanstack/react-router";

import { privateRoute } from "@/routes/private/_private";

export const rolesRoute = createRoute({
  getParentRoute: () => privateRoute,
  path: "/roles",
  component: Outlet,
  loader: async ({ parentMatchPromise }) => {
    await parentMatchPromise;
    return {};
  },
});
