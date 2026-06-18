import { createLazyRoute, getRouteApi } from "@tanstack/react-router";
import { useEffect } from "react";

import { titleCase } from "@/components/fsui/fscommon";
import { useSetPageInfo } from "@/components/fsui/fslayout";
import { ContentList as FsContentListPage } from "@/components/fsui/fspage-content-list";
import {
  useFilterSearchParam,
  usePaginationSearchParams,
} from "@/hooks/use-list-search-params";

const listContentRouteId = "/privateRoute/content/$schemaName" as const;

export const ContentListPage = () => {
  const listContentRoute = getRouteApi(listContentRouteId);
  const loaderData = listContentRoute.useLoaderData();
  const navigate = listContentRoute.useNavigate();
  const [pagination, setPagination] = usePaginationSearchParams();
  const [filter, setFilter] = useFilterSearchParam();
  const { schemaName } = loaderData;

  const schemaLabel = titleCase(schemaName);
  useSetPageInfo({
    title: `${schemaLabel} List`,
    breadcrumbs: [{ title: schemaLabel, href: "/content/" + schemaName }],
  });

  useEffect(() => {
    if (schemaName === "role") {
      navigate({ to: "/roles" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schemaName]);

  return (
    <FsContentListPage
      key={schemaName}
      schemaName={schemaName}
      filter={filter ?? undefined}
      initialPagination={pagination}
      onFilterChange={(newFilter) => {
        setFilter(newFilter ?? null);
        setPagination({ page: 1, limit: pagination.limit });
      }}
      onPaginationChange={(page, limit) => {
        setPagination({ page, limit });
      }}
    />
  );
};

export const contentListLazyRoute = createLazyRoute(listContentRouteId)({
  component: ContentListPage,
});
