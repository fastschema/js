import { createLazyRoute } from "@tanstack/react-router";
import { useFastSchema } from "fastschema/react";
import { useMemo } from "react";

import { useSetPageInfo } from "@/components/fsui/fslayout";

import { DashboardContentByType } from "./_components/dashboard-content-by-type";
import { DashboardGettingStarted } from "./_components/dashboard-getting-started";
import { DashboardQuickActions } from "./_components/dashboard-quick-actions";
import { DashboardRecentActivity } from "./_components/dashboard-recent-activity";
import { DashboardRecentContent } from "./_components/dashboard-recent-content";
import { DashboardStatsCards } from "./_components/dashboard-stats-cards";
import { useDashboardStats } from "./_components/use-dashboard-stats";

export const IndexPage = () => {
  const { fastschema } = useFastSchema();
  const { authUser } = fastschema.state();
  // Fetch stats once and share across widgets to avoid duplicate requests.
  const { stats, loading, error } = useDashboardStats();

  const greetingName = authUser?.first_name || authUser?.username || "there";

  // The page header owns the title, so the page body never repeats it. No meta
  // line: the stat cards below already carry the counts, and restating them
  // beside the title would say the same thing twice.
  useSetPageInfo(
    useMemo(
      () => ({
        tabTitle: "Dashboard",
        title: `Welcome back, ${greetingName}`,
        subtitle: "Here's an overview of your project.",
      }),
      [greetingName],
    ),
  );

  return (
    <div className="grid gap-4">
      <DashboardStatsCards
        stats={stats}
        loading={loading}
        error={error}
      />

      <DashboardQuickActions stats={stats} />

      <DashboardGettingStarted stats={stats} />

      {/* Three data panels on one row at lg+, proportioned by content density
          (feeds wider, the compact stat list narrower) so none drops alone.
          Stacks on smaller screens. */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <DashboardRecentActivity className="lg:col-span-4" />
        <DashboardRecentContent className="lg:col-span-5" />
        {/* Like the other panels, it is left out if it cannot be loaded. */}
        {!error && (
          <DashboardContentByType
            className="lg:col-span-3"
            stats={stats}
            loading={loading}
          />
        )}
      </div>
    </div>
  );
};

export const indexLazyRoute = createLazyRoute("/privateRoute/")({
  component: IndexPage,
});
