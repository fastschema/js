import { createLazyRoute } from "@tanstack/react-router";
import { Fragment } from "react";

export const IndexPage = () => {
  return (
    <Fragment>
      <div>Welcome to FastSchema Dash!</div>
    </Fragment>
  );
};

export const indexLazyRoute = createLazyRoute("/privateRoute/")({
  component: IndexPage,
});
