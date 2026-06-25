import { useFastSchema } from "fastschema/react";
import { useState, useEffect, useMemo, useRef } from "react";

import type { Filter, Pagination, FsFile } from "fastschema";

function getFilterKey(filter: Filter | undefined): string {
  if (!filter) return "";
  try {
    return JSON.stringify(filter, Object.keys(filter).sort());
  } catch {
    return JSON.stringify(filter);
  }
}

export function useFileList({
  page = 1,
  limit = 20,
  filter,
  sort,
  search,
}: {
  page?: number;
  limit?: number;
  filter?: Filter;
  sort?: string;
  search?: string;
}) {
  const { fastschema } = useFastSchema();
  const [refreshId, setRefreshId] = useState(0);
  const [content, setContent] = useState<{
    error?: Error;
    result?: Pagination<FsFile>;
    key?: string;
  }>({});
  const prevParamsRef = useRef<string>("");

  const filesFilter: Filter | undefined = useMemo(() => {
    if (search) {
      return {
        $and: [
          filter ?? {},
          {
            name: {
              $like: `%${search}%`,
            },
          },
        ],
      };
    }
    return filter;
  }, [search, filter]);

  // strict so the not-found guard below stays live instead of receiving a stub.
  const schema = fastschema.schema("file", { strict: true });

  const queryKey = useMemo(() => {
    const filterKey = getFilterKey(filesFilter);
    return `${page}-${limit}-${filterKey}-${sort || ""}-${search || ""}`;
  }, [page, limit, filesFilter, sort, search]);

  const fetchKey = `${queryKey}-${refreshId}`;
  const isFetching = content.key !== fetchKey;
  const isLoading = isFetching && !content.result;

  useEffect(() => {
    if (prevParamsRef.current === queryKey && content.key === fetchKey) {
      return;
    }

    prevParamsRef.current = queryKey;
    let cancelled = false;

    if (!schema) {
      setContent({
        error: new Error(`Schema not found: file`),
        key: fetchKey,
      });
      return;
    }

    (async () => {
      try {
        const rs = await schema.get<FsFile>({
          page,
          limit,
          filter: filesFilter,
          sort,
        });
        if (!cancelled) {
          setContent({
            result: rs,
            key: fetchKey,
          });
        }
      } catch (error) {
        if (!cancelled) {
          setContent({
            error: error as Error,
            key: fetchKey,
          });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchKey]);

  return {
    error: content?.error,
    result: content?.result,
    isLoading,
    isFetching,
    reFetch: () => setRefreshId((v) => v + 1),
  };
}
