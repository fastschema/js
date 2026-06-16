import { createRoute } from "@tanstack/react-router";
import { schemaDefinitionSchema } from "fastschema";
import z from "zod";

import { schemasRoute } from "..";

const schemaEditQueryStringSchema = z.object({
  schema: schemaDefinitionSchema.shape.name,
});

export type SchemaEditQueryString = z.infer<typeof schemaEditQueryStringSchema>;

export const schemaEditRoute = createRoute({
  getParentRoute: () => schemasRoute,
  path: "/edit",
  validateSearch: (search) => schemaEditQueryStringSchema.parse(search),
}).lazy(() => import("./edit").then((d) => d.schemaEditLazyRoute));
