import { createLazyRoute } from "@tanstack/react-router";
import { useFastSchema } from "fastschema/react";

import { useSetPageInfo } from "@/components/fsui/fslayout";

import { DashboardContentByType } from "./_components/dashboard-content-by-type";
import { DashboardGettingStarted } from "./_components/dashboard-getting-started";
import { DashboardQuickActions } from "./_components/dashboard-quick-actions";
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

      {/* Two balanced data panels. */}
      <div className="grid gap-4 lg:grid-cols-2">
        <DashboardRecentContent />
        <DashboardContentByType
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
