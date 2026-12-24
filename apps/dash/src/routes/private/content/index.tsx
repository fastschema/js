import {
  createRoute,
  Navigate,
  Outlet,
  useChildMatches,
} from "@tanstack/react-router";
import { useFastSchema } from "fastschema/react";

import { useSetPageInfo } from "@/components/fsui/fslayout";
import { FsTableEmptyState } from "@/components/fsui/fstable/table-empty-state";
import { privateRoute } from "@/routes/private/_private";

import { firstContentUrl } from "./first-content-url";

const pageInfo = {
  title: "Content",
  breadcrumbs: [{ title: "Content", href: "/content" }],
};

const NoContent = () => {
  useSetPageInfo(pageInfo);
  return (
    <FsTableEmptyState
      variant="no-records"
      title="There is no content yet"
      description="Content is stored by schema. Create a schema first."
    />
  );
};

/** `/content` has no page of its own: open the first schema of the menu. */
const ContentIndex = () => {
  const { fastschema } = useFastSchema();
  const url = firstContentUrl(fastschema.state().appConfig?.schemas ?? []);

  return url ? (
    <Navigate
      to={url}
      replace
    />
  ) : (
    <NoContent />
  );
};

const ContentLayout = () => {
  const hasPage = useChildMatches().length > 0;
  return hasPage ? <Outlet /> : <ContentIndex />;
};

export const contentRoute = createRoute({
  getParentRoute: () => privateRoute,
  path: "/content",
  component: ContentLayout,
  loader: async ({ parentMatchPromise }) => {
    await parentMatchPromise;
    return {};
  },
});
