import { createRoute, Outlet } from "@tanstack/react-router";

import { privateRoute } from "../_private";

export const webhooksRoute = createRoute({
  getParentRoute: () => privateRoute,
  path: "/webhooks",
  component: Outlet,
});

export const webhooksListRoute = createRoute({
  getParentRoute: () => webhooksRoute,
  path: "/",
}).lazy(() => import("./webhooks.lazy").then((d) => d.webhooksLazyRoute));

export const webhookDeliveriesRoute = createRoute({
  getParentRoute: () => webhooksRoute,
  path: "/deliveries",
}).lazy(() => import("./deliveries.lazy").then((d) => d.deliveriesLazyRoute));
