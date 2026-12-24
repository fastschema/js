import { createRoute } from "@tanstack/react-router";

import { schemasRoute } from "..";

export interface SchemaEditQueryString {
  schema: string;
}

export const schemaEditRoute = createRoute({
  getParentRoute: () => schemasRoute,
  path: "/edit",
  // Any name is fine here: the page says so when there is no such schema. The
  // router parses a name of digits as a number.
  validateSearch: (search: Record<string, unknown>): SchemaEditQueryString => ({
    schema: String(search.schema ?? ""),
  }),
}).lazy(() => import("./edit").then((d) => d.schemaEditLazyRoute));
