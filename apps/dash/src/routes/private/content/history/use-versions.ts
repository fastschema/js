import { useFastSchema } from "fastschema/react";
import { useCallback, useEffect, useState } from "react";

import type { ContentVersion, PKType } from "fastschema";

const PAGE_SIZE = 20;

/** The versions of a record with the newest first, loaded page by page. */
export const useVersions = (schemaName: string, id: PKType) => {
  const { fastschema } = useFastSchema();
  const [items, setItems] = useState<ContentVersion[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error>();

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    fastschema
      .schema(schemaName)
      .versions(id, { page, limit: PAGE_SIZE })
      .then((result) => {
        if (!active) return;
        setError(undefined);
        setTotal(result.total);
        setItems((previous) => {
          if (page === 1) return result.items;
          // A new version moves the others to the next page.
          const known = new Set(previous.map((version) => version.number));
          return [
            ...previous,
            ...result.items.filter((version) => !known.has(version.number)),
          ];
        });
      })
      .catch((error_: unknown) => {
        if (active) setError(error_ as Error);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fastschema, schemaName, id, page]);

  const loadMore = useCallback(() => setPage((current) => current + 1), []);

  return { items, total, isLoading, error, loadMore };
};
