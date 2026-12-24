import { createRoute } from "@tanstack/react-router";

import { privateRoute } from "@/routes/private/_private";

export const accountRoute = createRoute({
  getParentRoute: () => privateRoute,
  path: "/account",
  staleTime: 0,
  loader: async ({ parentMatchPromise, context }) => {
    await parentMatchPromise;
    return { user: await context.fastschema.auth().me() };
  },
}).lazy(() => import("./account").then((d) => d.accountLazyRoute));
