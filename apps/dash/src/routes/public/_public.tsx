import { createRoute, Outlet } from "@tanstack/react-router";
import { Fragment } from "react/jsx-runtime";

import { rootRoute } from "../_root";

export const PublicRouteLayout = () => {
  return (
    <Fragment>
      <Outlet />
    </Fragment>
  );
};

export const publicRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "publicRoute",
  component: PublicRouteLayout,
});
