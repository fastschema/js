import type { PageInfo } from "./store";

/**
 * "jane - Users - Acme": the most specific name comes first, because a narrow
 * browser tab cuts the end.
 */
export const getDocumentTitle = (
  { title, tabTitle, breadcrumbs = [] }: PageInfo,
  appName?: string,
): string => {
  // The first breadcrumb is the Dashboard on every page.
  const trail = breadcrumbs.slice(1).map((breadcrumb) => breadcrumb.title);
  const page = trail.length > 0 ? trail.reverse() : [tabTitle ?? title];
  return [...new Set([...page, appName])].filter(Boolean).join(" - ");
};
