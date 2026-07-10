import { FilterXIcon, InboxIcon } from "lucide-react";

import type { ReactNode } from "react";

export type FsTableEmptyVariant = "no-records" | "no-matches";

export interface FsTableEmptyStateProps {
  /**
   * An empty schema and a filter that matched nothing are different problems and
   * need different exits, so they are never collapsed into one message.
   */
  variant: FsTableEmptyVariant;
  title: string;
  description?: string;
  action?: ReactNode;
}

export const FsTableEmptyState = ({
  variant,
  title,
  description,
  action,
}: FsTableEmptyStateProps) => {
  const Icon = variant === "no-matches" ? FilterXIcon : InboxIcon;

  return (
    <div
      data-slot="table-empty-state"
      className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center"
    >
      <div className="bg-muted text-muted-foreground rounded-full p-3">
        <Icon
          aria-hidden="true"
          className="size-5"
        />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-medium">{title}</p>
        {description && (
          <p className="text-muted-foreground max-w-sm text-sm">
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  );
};
