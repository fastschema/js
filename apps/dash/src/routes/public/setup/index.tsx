import { createRoute } from "@tanstack/react-router";
import * as z from "zod";

import { rootRoute } from "@/routes/_root";

const setupQueryStringSchema = z.object({
  token: z.string().optional(),
});

export type SetupQueryString = z.infer<typeof setupQueryStringSchema>;

export const setupRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/setup",
  validateSearch: (search) => setupQueryStringSchema.parse(search),
}).lazy(() => import("./setup").then((d) => d.setupLazyRoute));
