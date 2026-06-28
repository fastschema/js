import { createLazyRoute } from "@tanstack/react-router";
import { useFastSchema } from "fastschema/react";

import { useSetPageInfo } from "@/components/fsui/fslayout";

import { DashboardContentByType } from "./_components/dashboard-content-by-type";
import { DashboardGettingStarted } from "./_components/dashboard-getting-started";
import { DashboardQuickActions } from "./_components/dashboard-quick-actions";
import { DashboardRecentActivity } from "./_components/dashboard-recent-activity";
import { DashboardRecentContent } from "./_components/dashboard-recent-content";
import { DashboardStatsCards } from "./_components/dashboard-stats-cards";
import { useDashboardStats } from "./_components/use-dashboard-stats";

export const IndexPage = () => {
  useSetPageInfo({ title: "Dashboard" });

  const { fastschema } = useFastSchema();
  const { authUser } = fastschema.state();
  // Fetch stats once and share across widgets to avoid duplicate requests.
  const { stats, loading, error } = useDashboardStats();

  const greetingName = authUser?.first_name || authUser?.username || "there";

  return (
    <div className="grid gap-4 p-4">
      <div>
        <h1 className="text-xl font-semibold">Welcome back, {greetingName}</h1>
        <p className="text-muted-foreground text-sm">
          Here&apos;s an overview of your project.
        </p>
      </div>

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
        <DashboardContentByType
          className="lg:col-span-3"
          stats={stats}
          loading={loading}
        />
      </div>
    </div>
  );
};

export const indexLazyRoute = createLazyRoute("/privateRoute/")({
  component: IndexPage,
});
