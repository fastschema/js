import {
  Block,
  createRoute,
  Outlet,
  useLocation,
} from "@tanstack/react-router";
import { useFastSchema } from "fastschema/react";
import { Fragment } from "react/jsx-runtime";

import { logger } from "@/lib/logger";
import { RequireAuth } from "@/lib/use-require-auth";
import { AppSidebar, usePageInfo, AppLayout } from "@/components/fsui/fslayout";

import { rootRoute } from "../_root";

import { getSidebarMenuGroups } from "./_components/sidebar";

export const Sidebar = () => {
  const href = useLocation().href;
  const { fastschema } = useFastSchema();
  const appState = fastschema.state();

  return (
    <AppSidebar
      logo={{
        description: appState.appConfig?.version,
      }}
      currentUrl={href}
      menus={getSidebarMenuGroups(appState.appConfig?.schemas || [])}
    />
  );
};

export const PageBlocker = () => {
  const { hasUnsavedChanges } = usePageInfo();

  return (
    <Block
      enableBeforeUnload={!!hasUnsavedChanges}
      shouldBlockFn={() => {
        if (!hasUnsavedChanges) {
          return false;
        }

        // eslint-disable-next-line no-alert
        return !confirm("Changes you made may not be saved.");
      }}
    />
  );
};

export const PrivateRouteLayout = () => {
  logger.info("PrivateRouteLayout rendering");
  return (
    <RequireAuth>
      <Fragment>
        <AppLayout Sidebar={Sidebar}>
          <PageBlocker />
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
