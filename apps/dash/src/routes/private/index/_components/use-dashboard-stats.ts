import { useFastSchema } from "fastschema/react";
import { useEffect, useState } from "react";

// Per-content-schema record count returned by GET /api/tool/stats.
export interface SchemaCount {
  schema: string;
  label: string;
  count: number;
}

// Mirror of the backend StatsData payload (services/tool/tool.go).
// Declared locally because the SDK does not export this type yet.
export interface DashboardStats {
  totalSchemas: number;
  totalUsers: number;
  totalRoles: number;
  totalFiles: number;
  totalContent: number;
  contentCounts: SchemaCount[];
}

export interface UseDashboardStatsResult {
  stats: DashboardStats | null;
  loading: boolean;
  // True when the stats request fails (e.g. 403 for a restricted user).
  // Consumers use this to gracefully hide the stats widgets.
  error: boolean;
}

export const useDashboardStats = (): UseDashboardStatsResult => {
  const { fastschema } = useFastSchema();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(false);

    fastschema
      .request()
      .get<DashboardStats>("/tool/stats")
      .then((data) => {
        if (active) setStats(data);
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
  }, [fastschema]);

  return { stats, loading, error };
};
