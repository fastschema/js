import { Link } from "@tanstack/react-router";
import { Database } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

import type { DashboardStats } from "./use-dashboard-stats";

interface DashboardContentByTypeProps {
  stats: DashboardStats | null;
  loading: boolean;
  className?: string;
}

export const DashboardContentByType = ({
  stats,
  loading,
  className,
}: DashboardContentByTypeProps) => {
  // Defensive: older/mismatched APIs may omit contentCounts entirely.
  const items = stats?.contentCounts ?? [];

  return (
    <Card className={cn("gap-3 py-4", className)}>
      <CardHeader>
        <CardTitle className="text-sm font-medium">Content by type</CardTitle>
      </CardHeader>
      <CardContent>
        {loading || !stats ? (
          <div className="grid gap-1">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
          </div>
        ) : items.length === 0 ? (
          <p className="text-muted-foreground py-2 text-sm">
            No content types yet.
          </p>
        ) : (
          // Cap height and scroll so many content types don't stretch the page.
          <div className="grid max-h-72 gap-1 overflow-y-auto pr-1">
            {items.map((item) => (
              <Link
                key={item.schema}
                to="/content/$schemaName"
                params={{ schemaName: item.schema }}
                className="hover:bg-muted flex items-center justify-between rounded-md px-2 py-1.5"
              >
                <span className="flex items-center gap-2 text-sm">
                  <Database className="text-muted-foreground size-4" />
                  {item.schema}
                </span>
                <Badge variant="secondary">{item.count}</Badge>
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
