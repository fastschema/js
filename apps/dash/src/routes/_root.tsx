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

import {
  Loading,
  setGlobalLinkComponent,
  setGlobalNavigateFunction,
} from "@/components/fsui/fscommon";
import { StartError } from "@/components/start-error";
import { Toaster } from "@/components/ui/sonner";
import { applyBrandDocument } from "@/lib/apply-brand-document";
import { logger } from "@/lib/logger";

import type { FastSchema } from "fastschema";

setGlobalLinkComponent(({ children, href, ...linkProps }) => {
  // Collapsible group rows (e.g. schema-prefix sections) have no href —
  // they only toggle. Render a plain anchor so we never pass an undefined
  // target into TanStack Router's <Link to>.
  if (href === undefined) {
    return <a {...linkProps}>{children}</a>;
  }

  // External URLs (http/https) open in a new tab via a native anchor;
  // TanStack Router's <Link to> only resolves internal route paths.
  if (typeof href === "string" && /^https?:\/\//i.test(href)) {
    return (
      <a
        {...linkProps}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
      >
        {children}
      </a>
    );
  }

  return (
    <Link
      {...linkProps}
      to={href}
    >
      {children}
    </Link>
  );
});

export const RootLayout = () => {
  const rootRoute = getRouteApi("__root__");
  const { fastschema } = rootRoute.useLoaderData();
  const navigate = useNavigate();
  setGlobalNavigateFunction((url: string) => {
    // Support an optional query string in the url (e.g. "/users/edit?id=1")
    // by splitting it into TanStack Router's { to, search } shape.
    const [to, queryString] = url.split("?");
    const search = queryString
      ? Object.fromEntries(new URLSearchParams(queryString))
      : undefined;
    navigate({ to, search });
  });

  if (!fastschema.state().initialized) {
    return (
      <Loading
        text={`Initializing ${fastschema.brand().name}...`}
        opacity={90}
        size="large"
      />
    );
  }

  if (fastschema.state().error) {
    return <StartError fastschema={fastschema} />;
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
    applyBrandDocument(fastschema.state().brand);
    return { fastschema };
  },
});
