import { createRoute, Outlet, useLocation } from "@tanstack/react-router";
import { useFastSchema } from "fastschema/react";
import { Fragment } from "react/jsx-runtime";

import { BrandLogo } from "@/components/fsui/fscommon";
import { AppSidebar, AppLayout } from "@/components/fsui/fslayout";
import { LeaveGuard } from "@/components/leave-guard";
import { RequireAuth } from "@/hooks/use-require-auth";
import { logger } from "@/lib/logger";

import { rootRoute } from "../_root";

import { SchemaSearchCommand } from "./_components/schema-search-command";
import { getSidebarMenuGroups } from "./_components/sidebar";

export const Sidebar = () => {
  const href = useLocation().href;
  const { fastschema } = useFastSchema();
  const appState = fastschema.state();
  const schemas = appState.appConfig?.schemas || [];
  const brand = fastschema.brand();
  const isRoot = !!appState.authUser?.roles?.some((role) => role.root);

  return (
    <AppSidebar
      logo={{
        icon: <BrandLogo logo={brand.logo} />,
        title: brand.name,
        description: brand.description || appState.appConfig?.version,
      }}
      currentUrl={href}
      headerSlot={<SchemaSearchCommand schemas={schemas} />}
      menus={getSidebarMenuGroups(schemas, {
        isRoot,
        hasWebhooks: !!appState.appConfig?.webhooks,
        hasJobs: !!appState.appConfig?.plugin_jobs,
        hasBackups: !!appState.appConfig?.backups,
      })}
    />
  );
};

export const PrivateRouteLayout = () => {
  logger.info("PrivateRouteLayout rendering");
  const { fastschema } = useFastSchema();
  return (
    <RequireAuth>
      <Fragment>
        <AppLayout
          Sidebar={Sidebar}
          appName={fastschema.brand().name}
        >
          <LeaveGuard />
          <Outlet />
        </AppLayout>
      </Fragment>
    </RequireAuth>
  );
};

export const privateRoute = createRoute({
  id: "privateRoute",
  staleTime: Infinity,
  getParentRoute: () => rootRoute,
  component: PrivateRouteLayout,
  loader: async ({ parentMatchPromise }) => {
    await parentMatchPromise;
  },
});
