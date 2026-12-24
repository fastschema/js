import { Link } from "@tanstack/react-router";
import { useFastSchema } from "fastschema/react";
import {
  Database,
  FileStack,
  Package,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import type { DashboardStats } from "./use-dashboard-stats";
import type { LucideIcon } from "lucide-react";

interface StatCardDef {
  label: string;
  icon: LucideIcon;
  to: string;
  value: (s: DashboardStats, schemas: number) => number;
}

const STAT_CARDS: StatCardDef[] = [
  {
    label: "Schemas",
    icon: Package,
    to: "/schemas",
    value: (_, schemas) => schemas,
  },
  {
    label: "Content",
    icon: Database,
    to: "/schemas",
    value: (s) => s.totalContent,
  },
  { label: "Files", icon: FileStack, to: "/files", value: (s) => s.totalFiles },
  { label: "Users", icon: UserRound, to: "/users", value: (s) => s.totalUsers },
  {
    label: "Roles & Permissions",
    icon: ShieldCheck,
    to: "/roles",
    value: (s) => s.totalRoles,
  },
];

interface DashboardStatsCardsProps {
  stats: DashboardStats | null;
  loading: boolean;
  error: boolean;
}

export const DashboardStatsCards = ({
  stats,
  loading,
  error,
}: DashboardStatsCardsProps) => {
  // Like the Schemas page. The number in the stats also has the tables that
  // join two schemas.
  const { fastschema } = useFastSchema();
  const schemaCount = fastschema.state().appConfig?.schemas.length ?? 0;

  // Stats enforce access at the API layer; on failure hide the whole group.
  if (error) return null;

  // The Content card has no aggregate page; deep-link to the busiest content
  // type (contentCounts is sorted desc), falling back to schema management when
  // there is no content schema at all.
  const firstContentSchema = stats?.contentCounts?.[0]?.schema;

  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
      {STAT_CARDS.map((card) => {
        const Icon = card.icon;
        const body = (
          <Card className="hover:border-primary/40 py-0 transition-colors">
            <CardContent className="flex items-center gap-3 p-3">
              <div className="bg-muted text-muted-foreground flex h-9 w-9 items-center justify-center rounded-md">
                <Icon className="size-4" />
              </div>
              <div className="grid gap-0.5">
                <span className="text-muted-foreground text-xs font-medium">
                  {card.label}
                </span>
                {loading || !stats ? (
                  <Skeleton className="h-6 w-10" />
                ) : (
                  <span className="text-xl leading-none font-semibold">
                    {card.value(stats, schemaCount)}
                  </span>
                )}
              </div>
            </CardContent>
          </Card>
        );

        if (card.label === "Content" && firstContentSchema) {
          return (
            <Link
              key={card.label}
              to="/content/$schemaName"
              params={{ schemaName: firstContentSchema }}
            >
              {body}
            </Link>
          );
        }

        return (
          <Link
            key={card.label}
            to={card.to}
          >
            {body}
          </Link>
        );
      })}
    </div>
  );
};
