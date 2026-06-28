import { createRoute } from "@tanstack/react-router";

import { privateRoute } from "../_private";

export const activityRoute = createRoute({
  getParentRoute: () => privateRoute,
  path: "/activity",
}).lazy(() => import("./activity.lazy").then((d) => d.activityLazyRoute));
