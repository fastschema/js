import {
  createRootRouteWithContext,
  getRouteApi,
  HeadContent,
  Link,
  Outlet,
  useNavigate,
} from "@tanstack/react-router";
// import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";
import { FastSchemaContext } from "fastschema/react";
import { NuqsAdapter } from "nuqs/adapters/tanstack-router";

import { Toaster } from "@/components/ui/sonner";
import { logger } from "@/lib/logger";
import {
  AlertError,
  Loading,
  setGlobalLinkComponent,
  setGlobalNavigateFunction,
} from "@/components/fsui/fscommon";

import type { FastSchema } from "fastschema";

setGlobalLinkComponent(({ children, href, ...linkProps }) => (
  <Link
    {...linkProps}
    to={href}
  >
    {children}
  </Link>
));

export const RootLayout = () => {
  const rootRoute = getRouteApi("__root__");
  const { fastschema } = rootRoute.useLoaderData();
  const navigate = useNavigate();
  setGlobalNavigateFunction((url: string) => {
    navigate({ to: url });
  });

  if (!fastschema.state().initialized) {
    return (
      <Loading
        text="Initializing FastSchema..."
        opacity={90}
        size="large"
      />
    );
  }

  if (fastschema.state().error) {
    return <AlertError error={fastschema.state().error} />;
  }

  logger.info("RootLayout rendering main content");
  return (
    <NuqsAdapter>
      <FastSchemaContext.Provider
        value={{
          fastschema,
          setAuthUser: (user) => fastschema.setAuthUser(user),
        }}
      >
        <HeadContent />
        <Outlet />
        {/* <TanStackRouterDevtools position="bottom-right" /> */}
        <Toaster richColors />
      </FastSchemaContext.Provider>
    </NuqsAdapter>
  );
};

export const rootRoute = createRootRouteWithContext<{
  fastschema: FastSchema;
}>()({
  staleTime: Infinity,
  component: RootLayout,
  loader: async ({ context }) => {
    const { fastschema } = context;
    await fastschema.init();
    return { fastschema };
  },
});
