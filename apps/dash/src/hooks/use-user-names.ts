import { useFastSchema } from "fastschema/react";
import { useEffect, useMemo, useState } from "react";

import type { User } from "fastschema";

/**
 * The names of users by their ID. Names that cannot be read, for example
 * without the permission for users, are left out.
 */
export const useUserNames = (
  ids: (string | undefined)[],
): Record<string, string> => {
  const { fastschema } = useFastSchema();
  const [names, setNames] = useState<Record<string, string>>({});
  const missing = useMemo(
    () =>
      Array.from(new Set(ids))
        .filter((id): id is string => !!id && !(id in names))
        .sort()
        .join(","),
    [ids, names],
  );

  useEffect(() => {
    if (!missing) return;
    let active = true;
    const wanted = missing.split(",");
    fastschema
      .schema("user")
      .get<User>({
        select: ["id", "username", "email"],
        filter: { id: { $in: wanted } },
        limit: wanted.length,
      })
      .then(({ items }) => {
        if (!active) return;
        const found = Object.fromEntries(
          items.map((user) => [user.id, user.username || user.email]),
        );
        // An empty name keeps a deleted user from being asked for again.
        const unknown = Object.fromEntries(wanted.map((id) => [id, ""]));
        setNames((prev) => ({ ...prev, ...unknown, ...found }));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [fastschema, missing]);

  return names;
};
