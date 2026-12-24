import { useEffect } from "react";
import { create } from "zustand";

import type { ReactNode } from "react";

export type BreadcrumbType = {
  title: string;
  href?: string;
};

/** Drives the page header's status pill. Pages that never save leave it unset. */
export type SaveState = "saved" | "dirty" | "saving";

export type PageInfo = {
  title?: string;
  /** Name in the browser tab of a page without breadcrumbs. */
  tabTitle?: string;
  subtitle?: string;
  breadcrumbs?: BreadcrumbType[];
  actions?: ReactNode;
  /** Identification line under the title: record id, timestamps. */
  metaItems?: ReactNode;
  hasUnsavedChanges?: boolean;
  saveState?: SaveState;
};

export const defaultPageInfo: PageInfo = {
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
        hasUnsavedChanges: false,
      });
  }, [pageInfo, setPageInfo]);
};

export const setPageInfo = (pageInfo: PageInfo) => {
  useAppLayoutState.getState().setPageInfo(pageInfo);
};

/**
 * Merges into the current page info instead of replacing it, so a page can push
 * a dirty flag or an action cluster without restating its title and breadcrumbs.
 */
export const patchPageInfo = (patch: Partial<PageInfo>) => {
  useAppLayoutState.setState((state) => ({
    // Written straight to the store: the stored breadcrumbs are already
    // normalized, and running them back through setPageInfo would prepend the
    // Dashboard crumb a second time.
    pageInfo: { ...state.pageInfo, ...patch },
  }));
};
