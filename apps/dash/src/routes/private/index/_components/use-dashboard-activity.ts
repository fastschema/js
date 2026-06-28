import { useFastSchema } from "fastschema/react";
import { useEffect, useState } from "react";

import type { ActivityList, ActivityRow } from "../../activity/use-activity";

export interface UseDashboardActivityResult {
  items: ActivityRow[];
  loading: boolean;
  // True when the request fails (e.g. 403); the widget hides itself.
  error: boolean;
}

// Fetches the most recent audit-trail entries for the dashboard widget. Unlike
// the full Activity page this takes no filters, so a plain effect suffices.
export const useDashboardActivity = (
  limit = 8,
): UseDashboardActivityResult => {
  const { fastschema } = useFastSchema();
  const [items, setItems] = useState<ActivityRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(false);

    fastschema
      .request()
      .get<ActivityList>(`/tool/activity?limit=${limit}&page=1`)
      .then((data) => {
        if (active) setItems(data?.items ?? []);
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
