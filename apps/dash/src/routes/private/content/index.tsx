import { createRoute, Outlet } from "@tanstack/react-router";

import { privateRoute } from "@/routes/private/_private";

export const contentRoute = createRoute({
  getParentRoute: () => privateRoute,
  path: "/content",
  component: Outlet,
  loader: async ({ parentMatchPromise }) => {
    await parentMatchPromise;
    return {};
  },
});
