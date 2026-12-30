import { createRoute } from "@tanstack/react-router";

import { privateRoute } from "../_private";

export const backupsRoute = createRoute({
  getParentRoute: () => privateRoute,
  path: "/backups",
}).lazy(() => import("./backups.lazy").then((d) => d.backupsLazyRoute));
