import { useFastSchema } from "fastschema/react";
import { useEffect, useState } from "react";

import type { FastSchema, Role } from "fastschema";

const PAGE_SIZE = 100;

const loadRoles = async (fastschema: FastSchema): Promise<Role[]> => {
  const roles: Role[] = [];
  for (let page = 1, last = 1; page <= last; page++) {
    const result = await fastschema.schema("role").get<Role>({
      select: ["id", "name", "description", "root"],
      sort: "id",
      page,
      limit: PAGE_SIZE,
    });
    roles.push(...result.items);
    last = result.last_page;
  }
  // The server cannot sort roles by name.
  return roles.sort((a, b) => a.name.localeCompare(b.name));
};

/** The roles that a key can have. The server refuses root roles. */
export const useAssignableRoles = () => {
  const { fastschema } = useFastSchema();
  const [roles, setRoles] = useState<Role[]>();
  const [error, setError] = useState<Error>();

  useEffect(() => {
    let active = true;
    loadRoles(fastschema)
      .then((all) => {
        if (active) setRoles(all.filter((role) => !role.root));
      })
      .catch((error_: unknown) => {
        if (!active) return;
        setError(error_ instanceof Error ? error_ : new Error(String(error_)));
      });
    return () => {
      active = false;
    };
  }, [fastschema]);

  return { roles, error };
};
