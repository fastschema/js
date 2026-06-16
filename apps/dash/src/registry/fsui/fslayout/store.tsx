import { useEffect } from "react";
import { create } from "zustand";

export type BreadcrumbType = {
  title: string;
  href?: string;
};

export type PageInfo = {
  title?: string;
  breadcrumbs?: BreadcrumbType[];
  actions?: React.ReactNode;
  hasUnsavedChanges?: boolean;
};

export const defaultPageInfo: PageInfo = {
  title: "FastSchema",
  hasUnsavedChanges: false,
  breadcrumbs: [
    {
      title: "Dashboard",
      href: "/",
    },
  ],
};

export type AppLayoutState = {
  pageInfo: PageInfo;
  setPageInfo: (info: PageInfo) => void;
};

export const useAppLayoutState = create<AppLayoutState>((set) => ({
  pageInfo: defaultPageInfo,
  setPageInfo: (pageInfo: PageInfo) => {
    set({
      pageInfo: {
        ...pageInfo,
        breadcrumbs: [
          { title: "Dashboard", href: "/" },
          ...(pageInfo.breadcrumbs || []),
        ],
      },
    });
  },
}));

export const usePageInfo = () => {
  return useAppLayoutState((state) => state.pageInfo);
};

export const useSetPageInfo = (pageInfo: PageInfo) => {
  const setPageInfo = useAppLayoutState((state) => state.setPageInfo);
  useEffect(() => {
    setPageInfo(pageInfo);
    return () =>
      setPageInfo({
        title: defaultPageInfo.title,
        hasUnsavedChanges: false,
      });
  }, [pageInfo, setPageInfo]);
};

export const setPageInfo = (pageInfo: PageInfo) => {
  useAppLayoutState.getState().setPageInfo(pageInfo);
};
