import { createRoute } from "@tanstack/react-router";

import { privateRoute } from "../_private";

export const jobsRoute = createRoute({
  getParentRoute: () => privateRoute,
  path: "/jobs",
}).lazy(() => import("./jobs.lazy").then((d) => d.jobsLazyRoute));
