import { createRoute, Outlet } from "@tanstack/react-router";

import { privateRoute } from "@/routes/private/_private";

export const usersRoute = createRoute({
  getParentRoute: () => privateRoute,
  path: "/users",
  component: Outlet,
  loader: async ({ parentMatchPromise }) => {
    await parentMatchPromise;
    return {};
  },
});
