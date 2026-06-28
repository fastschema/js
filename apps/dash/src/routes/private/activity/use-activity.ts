import { useFastSchema } from "fastschema/react";
import { useCallback, useEffect, useState } from "react";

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

export interface ActivityFilters {
  schema?: string;
  action?: string;
  actor?: string;
  from?: string;
  to?: string;
}

export interface UseActivityResult {
  data: ActivityList | null;
  loading: boolean;
  // True when the request fails (e.g. 403 for users without the permission).
  error: boolean;
  forbidden: boolean;
  reload: () => void;
}

const buildQuery = (
  filters: ActivityFilters,
  page: number,
  limit: number,
): string => {
  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("limit", String(limit));
  if (filters.schema) params.set("schema", filters.schema);
  if (filters.action) params.set("action", filters.action);
  if (filters.actor) params.set("actor", filters.actor);
  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);
  return params.toString();
};

export const useActivity = (
  filters: ActivityFilters,
  page: number,
  limit: number,
): UseActivityResult => {
  const { fastschema } = useFastSchema();
  const [data, setData] = useState<ActivityList | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [forbidden, setForbidden] = useState(false);
  const [nonce, setNonce] = useState(0);

  const reload = useCallback(() => setNonce((n) => n + 1), []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(false);
    setForbidden(false);

    const query = buildQuery(filters, page, limit);

    fastschema
      .request()
      .get<ActivityList>(`/tool/activity?${query}`)
      .then((result) => {
        if (active) setData(result ?? null);
      })
      .catch((error_: unknown) => {
        if (!active) return;
        setError(true);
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
