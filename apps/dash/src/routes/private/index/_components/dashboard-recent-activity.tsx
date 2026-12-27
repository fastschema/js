import { Link } from "@tanstack/react-router";

import { Time } from "@/components/fsui/fscommon";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useApiKeyNames } from "@/hooks/use-api-key-names";
import { useUserNames } from "@/hooks/use-user-names";
import { cn } from "@/lib/utils";
import { ActionBadge } from "@/routes/private/activity/activity-action-badge";
import { actorLabel } from "@/routes/private/activity/activity-links";

import { useDashboardActivity } from "./use-dashboard-activity";

export const DashboardRecentActivity = ({
  className,
}: {
  className?: string;
}) => {
  const { items, loading, error } = useDashboardActivity(8);
  const userNames = useUserNames(
    items.map(({ actor_id, actor_type }) =>
      actor_type === "api_key" ? undefined : actor_id,
    ),
  );
  const keyNames = useApiKeyNames(
    items.some(({ actor_type }) => actor_type === "api_key"),
  );
  const names = { ...userNames, ...keyNames };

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
                <span className="min-w-0 text-xs">
                  <span className="block truncate font-mono">
                    {item.schema_name}
                  </span>
                  <span className="text-muted-foreground block truncate">
                    {actorLabel(item, names)},{" "}
                    <Time
                      value={item.created_at}
                      format="relative"
                    />
                  </span>
                </span>
                <ActionBadge action={item.action} />
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
