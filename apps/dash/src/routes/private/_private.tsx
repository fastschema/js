import {
  Block,
  createRoute,
  Outlet,
  useLocation,
} from "@tanstack/react-router";
import { useFastSchema } from "fastschema/react";
import { Fragment } from "react/jsx-runtime";

import { BrandLogo } from "@/components/fsui/fscommon";
import {
  AppSidebar,
  usePageInfo,
  AppLayout,
  useAppLayoutState,
} from "@/components/fsui/fslayout";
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

  return (
    <AppSidebar
      logo={{
        icon: <BrandLogo logo={brand.logo} />,
        title: brand.name,
        description: brand.description || appState.appConfig?.version,
      }}
      currentUrl={href}
      headerSlot={<SchemaSearchCommand schemas={schemas} />}
      menus={getSidebarMenuGroups(schemas)}
    />
  );
};

export const PageBlocker = () => {
  const { hasUnsavedChanges } = usePageInfo();

  return (
    <Block
      enableBeforeUnload={!!hasUnsavedChanges}
      shouldBlockFn={() => {
        // Read the flag straight from the store, not this render's closure. A
        // form that clears its dirty state and immediately navigates (create ->
        // the new record's edit page) does both in one tick, before React can
        // re-render this component; a stale closure would still block the
        // intended redirect and pop a spurious confirm.
        const dirty =
          useAppLayoutState.getState().pageInfo.hasUnsavedChanges;
        if (!dirty) {
          return false;
        }

        // Router blocking is synchronous: shouldBlockFn must return a boolean
        // now, so an async dialog (PopConfirm) cannot replace the native prompt.
        // eslint-disable-next-line no-alert
        return !confirm("Changes you made may not be saved.");
      }}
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
