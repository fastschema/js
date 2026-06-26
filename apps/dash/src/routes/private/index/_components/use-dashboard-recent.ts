import { useFastSchema } from "fastschema/react";
import { useEffect, useState } from "react";

// Mirror of the backend RecentItem payload (services/tool/tool.go).
export interface RecentItem {
  schema: string;
  label: string;
  id: string | number;
  title: string;
  updatedAt: string;
}

export interface UseDashboardRecentResult {
  items: RecentItem[];
  loading: boolean;
  // True when the request fails (e.g. 403); consumers hide the widget.
  error: boolean;
}

export const useDashboardRecent = (limit = 10): UseDashboardRecentResult => {
  const { fastschema } = useFastSchema();
  const [items, setItems] = useState<RecentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(false);

    fastschema
      .request()
      .get<RecentItem[]>(`/tool/recent?limit=${limit}`)
      .then((data) => {
        if (active) setItems(data ?? []);
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [fastschema, limit]);

  return { items, loading, error };
};
