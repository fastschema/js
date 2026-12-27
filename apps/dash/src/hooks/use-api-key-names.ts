import { useFastSchema } from "fastschema/react";
import { useEffect, useState } from "react";

/**
 * The names of the newest API keys by their ID, once they are needed. Only root
 * users can read them. For others the result is empty.
 */
export const useApiKeyNames = (isNeeded: boolean): Record<string, string> => {
  const { fastschema } = useFastSchema();
  const [names, setNames] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!isNeeded) return;
    let active = true;
    fastschema
      .apiKeys()
      .list({ limit: 100 })
      .then(({ items }) => {
        if (!active) return;
        setNames(Object.fromEntries(items.map(({ id, name }) => [id, name])));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [fastschema, isNeeded]);

  return names;
};
