import { useFastSchema } from "fastschema/react";
import { useCallback, useEffect, useState } from "react";

import { buildActivityQuery } from "./activity-filters";

import type { ActivityFilters } from "./activity-filters";

// Mirror of the backend fs.Activity row (fastschema/fs/activity.go). The
// changes/changed_keys payloads are JSON strings produced by the capture hooks.
export interface ActivityRow {
  id: string;
  actor_id?: string;
  actor_type?: string;
  action?: string;
  schema_name?: string;
  record_id?: string;
  ip?: string;
  method?: string;
  path?: string;
  trace_id?: string;
  changed_keys?: string;
  changes?: string;
  created_at?: string;
}

// Mirror of services/tool/activity.go ActivityList.
export interface ActivityList {
  total: number;
  per_page: number;
  current_page: number;
  last_page: number;
  items: ActivityRow[];
}

export interface UseActivityResult {
  data: ActivityList | null;
  loading: boolean;
  error?: Error;
  forbidden: boolean;
  reload: () => void;
}

export const useActivity = (
  filters: ActivityFilters,
  page: number,
  limit: number,
): UseActivityResult => {
  const { fastschema } = useFastSchema();
  const [data, setData] = useState<ActivityList | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error>();
  const [forbidden, setForbidden] = useState(false);
  const [nonce, setNonce] = useState(0);

  const reload = useCallback(() => setNonce((n) => n + 1), []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(undefined);
    setForbidden(false);

    const query = buildActivityQuery(filters, page, limit);

    fastschema
      .request()
      .get<ActivityList>(`/tool/activity?${query}`)
      .then((result) => {
        if (active) setData(result ?? null);
      })
      .catch((error_: unknown) => {
        if (!active) return;
        setError(error_ instanceof Error ? error_ : new Error(String(error_)));
        // Surface permission errors distinctly so the page can explain them.
        const status = (error_ as { status?: number })?.status;
        const message = String((error_ as { message?: string })?.message ?? "");
        if (status === 403 || /forbidden/i.test(message)) {
          setForbidden(true);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
    // `filters` is replaced wholesale on apply (stable between renders), so it
    // is safe to depend on the object directly.
  }, [fastschema, filters, page, limit, nonce]);

  return { data, loading, error, forbidden, reload };
};
