import { buildContentMenuItems } from "../_components/content-menu-grouping";

import type { SchemaDefinition } from "fastschema";

/** The page of the first schema in the Content menu of the sidebar. */
export const firstContentUrl = (
  schemas: SchemaDefinition[],
): string | undefined => {
  const [first] = buildContentMenuItems(schemas);
  return first?.url ?? first?.items?.[0]?.url;
};
