import { createRoute } from "@tanstack/react-router";
import * as z from "zod";

import { rootRoute } from "@/routes/_root";

export const forgotPasswordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/forgot-password",
}).lazy(() =>
  import("./forgot-password").then((d) => d.forgotPasswordLazyRoute),
);

const tokenQueryStringSchema = z.object({
  // Numbers and booleans are parsed before, but the token is always a text.
  token: z.coerce.string().optional(),
});

// The mails of the server lead to these pages.
export const activateRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/activate",
  validateSearch: (search) => tokenQueryStringSchema.parse(search),
}).lazy(() => import("./activate").then((d) => d.activateLazyRoute));

export const confirmEmailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/confirm-email",
  validateSearch: (search) => tokenQueryStringSchema.parse(search),
}).lazy(() => import("./confirm-email").then((d) => d.confirmEmailLazyRoute));

export const resetPasswordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/reset-password",
  validateSearch: (search) => tokenQueryStringSchema.parse(search),
}).lazy(() => import("./reset-password").then((d) => d.resetPasswordLazyRoute));
