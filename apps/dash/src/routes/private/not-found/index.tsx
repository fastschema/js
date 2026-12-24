import { createRoute } from "@tanstack/react-router";

import { RouteNotFound } from "@/components/route-messages";
import { privateRoute } from "@/routes/private/_private";

/** Every unknown address, so that the message appears inside the layout. */
export const notFoundRoute = createRoute({
  getParentRoute: () => privateRoute,
  path: "$",
  component: RouteNotFound,
});
