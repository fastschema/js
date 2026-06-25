import { createRoute } from "@tanstack/react-router";
import { z } from "zod";

import { usersRoute } from "../index";

import type { User } from "fastschema";

const userEditSearchParamsSchema = z.object({
  id: z.union([z.string(), z.number()]),
});

export type UserEditSearchParams = z.infer<typeof userEditSearchParamsSchema>;

export const usersEditRoute = createRoute({
  getParentRoute: () => usersRoute,
  path: "/edit",
  staleTime: 0,
  preload: false,
  validateSearch: (search) => userEditSearchParamsSchema.parse(search),
  loaderDeps: ({ search }) => ({ search }),
  loader: async ({ parentMatchPromise, context, deps }) => {
    await parentMatchPromise;
    const { fastschema } = context;
    const { id } = deps.search;
    const schema = fastschema.schema("user", { strict: true });

    if (!schema) {
      return {
        error: new Error(`Schema user not found`),
      };
    }

    const user = await schema.getById<User>(id, {
      loadRelations: true,
      selectOptions: {
        roles: {
          limit: 0,
          select: ["id", "name", "description"],
        },
      },
    });

    if (!user) {
      return {
        error: new Error(`User with id ${id} not found`),
      };
    }

    return {
      id,
      user,
      userSchema: schema,
    };
  },
}).lazy(() => import("./edit").then((d) => d.usersEditLazyRoute));
