import { createRoute } from "@tanstack/react-router";
import * as z from "zod";

import { rootRoute } from "@/routes/_root";

const loginQueryStringSchema = z.object({
  redirect: z.string().optional(),
  // When present, activates CLI mode: the dash delivers the credential to the
  // loopback listener at this carrier URL instead of storing it in the browser.
  cli: z.string().optional(),
});

export type LoginQueryString = z.infer<typeof loginQueryStringSchema>;

export const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login",
  validateSearch: (search) => loginQueryStringSchema.parse(search),
}).lazy(() => import("./login").then((d) => d.loginLazyRoute));
