import { Link } from "@tanstack/react-router";
import { formatDistanceToNow } from "date-fns";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { ActionBadge } from "@/routes/private/activity/activity-action-badge";

import { useDashboardActivity } from "./use-dashboard-activity";

const timeAgo = (iso?: string): string => {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime()) || date.getFullYear() < 1971) return "";
  return formatDistanceToNow(date, { addSuffix: true });
};

const actorLabel = (actorType?: string, actorId?: string): string => {
  if (actorType && actorType !== "user") return actorType;
  if (actorId) return actorId.slice(0, 8);
  return actorType ?? "—";
};

export const DashboardRecentActivity = ({
  className,
}: {
  className?: string;
}) => {
  const { items, loading, error } = useDashboardActivity(8);

  // Access is enforced at the API layer; on failure (e.g. 403) hide the widget.
  if (error) return null;

  return (
    <Card className={cn("gap-3 py-4", className)}>
      <CardHeader>
        <CardTitle className="text-sm font-medium">Recent activity</CardTitle>
        <CardAction>
          <Link
            to="/activity"
            className="text-muted-foreground hover:text-foreground text-xs"
          >
            View all
          </Link>
        </CardAction>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="grid gap-1">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
          </div>
        ) : items.length === 0 ? (
          <p className="text-muted-foreground py-2 text-sm">No activity yet.</p>
        ) : (
          <div className="grid max-h-72 gap-1 overflow-y-auto pr-1">
            {items.map((item) => (
              <Link
                key={item.id}
                to="/activity"
                className="hover:bg-muted flex min-w-0 items-center justify-between gap-2 rounded-md px-2 py-1.5"
              >
                <span className="flex min-w-0 items-center gap-2 text-sm">
                  <ActionBadge action={item.action} />
                  <span className="truncate font-mono text-xs">
                    {item.schema_name}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  <Badge variant="outline">
                    {actorLabel(item.actor_type, item.actor_id)}
                  </Badge>
                  <span className="text-muted-foreground text-xs">
                    {timeAgo(item.created_at)}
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
