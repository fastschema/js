import { Link } from "@tanstack/react-router";
import { formatDistanceToNow } from "date-fns";
import { Clock } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn, shortenIfUuid } from "@/lib/utils";

import { useDashboardRecent } from "./use-dashboard-recent";

const timeAgo = (iso: string): string => {
  const date = new Date(iso);
  // Guard invalid and zero-value dates (e.g. a missing timestamp serialized as
  // year 1), which would otherwise render as "over 2025 years ago".
  if (Number.isNaN(date.getTime()) || date.getFullYear() < 1971) return "";
  return formatDistanceToNow(date, { addSuffix: true });
};

export const DashboardRecentContent = ({
  className,
}: {
  className?: string;
}) => {
  const { items, loading, error } = useDashboardRecent(10);

  // Recent enforces access at the API layer; on failure hide the widget.
  if (error) return null;

  return (
    <Card className={cn("gap-3 py-4", className)}>
      <CardHeader>
        <CardTitle className="text-sm font-medium">Recent content</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="grid gap-1">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
          </div>
        ) : items.length === 0 ? (
          <p className="text-muted-foreground py-2 text-sm">
            No content updated yet.
          </p>
        ) : (
          // Cap height and scroll so a long recent list doesn't stretch the page.
          <div className="grid max-h-72 gap-1 overflow-y-auto pr-1">
            {items.map((item) => (
                <Link
                  key={`${item.schema}-${item.id}`}
                  to="/content/$schemaName/edit"
                  params={{ schemaName: item.schema }}
                  search={{ id: item.id }}
                  className="hover:bg-muted flex min-w-0 items-center justify-between gap-2 rounded-md px-2 py-1.5"
                >
                  <span className="flex min-w-0 items-center gap-2 text-sm">
                    <Clock className="text-muted-foreground size-4 shrink-0" />
                    <span
                      className="truncate"
                      title={item.title || undefined}
                    >
                      {item.title ? shortenIfUuid(item.title) : "(untitled)"}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <Badge variant="secondary">{item.schema}</Badge>
                    <span className="text-muted-foreground text-xs">
                      {timeAgo(item.updatedAt)}
                    </span>
                  </span>
                </Link>
              ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
