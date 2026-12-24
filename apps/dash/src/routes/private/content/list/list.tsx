import { createLazyRoute, getRouteApi } from "@tanstack/react-router";
import { CirclePlusIcon } from "lucide-react";
import { useEffect, useMemo } from "react";

import {
  getGlobalLinkComponent,
  slugToTitle,
} from "@/components/fsui/fscommon";
import { useSetPageInfo } from "@/components/fsui/fslayout";
import {
  ContentList as FsContentListPage,
  ContentListMetaLine,
} from "@/components/fsui/fspage-content-list";
import { Button } from "@/components/ui/button";
import {
  useFilterSearchParam,
  usePaginationSearchParams,
  useSortSearchParam,
} from "@/hooks/use-list-search-params";

const listContentRouteId = "/privateRoute/content/$schemaName" as const;

export const ContentListPage = () => {
  const listContentRoute = getRouteApi(listContentRouteId);
  const loaderData = listContentRoute.useLoaderData();
  const navigate = listContentRoute.useNavigate();
  const [pagination, setPagination] = usePaginationSearchParams();
  const [filter, setFilter] = useFilterSearchParam();
  const [sort, setSort] = useSortSearchParam();
  const { schemaName } = loaderData;
  const Link = getGlobalLinkComponent();

  const schemaLabel = slugToTitle(schemaName);
  useSetPageInfo(
    useMemo(
      () => ({
        title: schemaLabel,
        breadcrumbs: [{ title: schemaLabel, href: "/content/" + schemaName }],
        // Reads the count itself, and holds the line's height until it lands.
        metaItems: <ContentListMetaLine schemaName={schemaName} />,
        actions: (
          <Button
            size="sm"
            asChild
          >
            <Link href={`/content/${schemaName}/create`}>
              <CirclePlusIcon />
              Create
            </Link>
          </Button>
        ),
      }),
      [Link, schemaLabel, schemaName],
    ),
  );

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
      onPaginationChange={(page, limit, options) => {
        setPagination(
          { page, limit },
          { history: options?.replace ? "replace" : "push" },
        );
      }}
      sort={sort ?? undefined}
      onSortChange={(newSort) => {
        setSort(newSort ?? null);
        setPagination({ page: 1, limit: pagination.limit });
      }}
    />
  );
};

export const contentListLazyRoute = createLazyRoute(listContentRouteId)({
  component: ContentListPage,
});
