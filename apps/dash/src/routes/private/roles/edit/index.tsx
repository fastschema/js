import { createRoute } from "@tanstack/react-router";
import { z } from "zod";

import { rolesRoute } from "../index";

import type { Role } from "fastschema";

const roleEditSearchParamsSchema = z.object({
  id: z.union([z.string(), z.number()]),
});

export type ContentEditSearchParams = z.infer<
  typeof roleEditSearchParamsSchema
>;

export const rolesEditRoute = createRoute({
  getParentRoute: () => rolesRoute,
  path: "/edit",
  staleTime: 0,
  preload: false,
  validateSearch: (search) => roleEditSearchParamsSchema.parse(search),
  loaderDeps: ({ search }) => ({ search }),
  loader: async ({ parentMatchPromise, context, deps }) => {
    await parentMatchPromise;
    const { fastschema } = context;
    const { id } = deps.search;
    const schema = fastschema.schema("role", { strict: true });

    if (!schema) {
      return {
        error: new Error(`Schema role not found`),
      };
    }

    const role = await schema.getById<Role>(id, {
      loadRelations: true,
      selectOptions: {
        permissions: {
          limit: 0,
          select: ["id", "resource", "value", "modifier"],
        },
      },
    });

    if (!role) {
      return {
        error: new Error(`Role with id ${id} not found in schema role`),
      };
    }

    return {
      id,
      role,
      roleSchema: schema,
    };
  },
}).lazy(() => import("./edit").then((d) => d.rolesEditLazyRoute));
