import { Time } from "@/components/fsui/fscommon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import { useActorLabel } from "./use-actor-label";
import { useVersions } from "./use-versions";

import type { ContentVersion, PKType } from "fastschema";

const actions: Record<ContentVersion["action"], string> = {
  baseline: "Before the first change",
  create: "Created",
  update: "Changed",
  restore: "Restored",
};

export interface HistoryListProps {
  schemaName: string;
  id: PKType;
  onSelect: (version: ContentVersion, previous?: number) => void;
}

/** The versions of a record with the newest first. */
export const HistoryList = ({ schemaName, id, onSelect }: HistoryListProps) => {
  const { items, total, isLoading, error, loadMore } = useVersions(
    schemaName,
    id,
  );
  const actorLabel = useActorLabel(items);

  if (error) {
    return (
      <p
        role="alert"
        className="text-destructive text-sm"
      >
        {(error as Error & { status?: number }).status === 403
          ? "Your roles do not allow you to see the versions."
          : error.message}
      </p>
    );
  }

  return (
    <div className="min-h-0 flex-1 space-y-2 overflow-y-auto">
      {!isLoading && items.length === 0 && (
        <p className="text-muted-foreground text-sm">
          There are no versions yet. The next change creates the first one.
        </p>
      )}
      <ul
        aria-label="Versions"
        className="space-y-1"
      >
        {items.map((version, index) => (
          <li key={version.number}>
            <button
              type="button"
              className="hover:bg-muted focus-visible:ring-ring flex w-full cursor-pointer items-center gap-3 rounded-md border p-2 text-left text-sm outline-none focus-visible:ring-2"
              onClick={() => onSelect(version, items[index + 1]?.number)}
            >
              <span className="text-muted-foreground w-8 font-mono text-xs">
                {version.number}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block">
                  {actions[version.action]}
                  {version.restored_from > 0 &&
                    ` from version ${version.restored_from}`}
                </span>
                <span className="text-muted-foreground block truncate text-xs">
                  {actorLabel(version)}
                  {", "}
                  <Time
                    value={version.created_at}
                    format="datetime"
                  />
                </span>
              </span>
              {index === 0 && <Badge variant="secondary">Newest</Badge>}
            </button>
          </li>
        ))}
      </ul>
      {isLoading && <p className="text-muted-foreground text-sm">Loading...</p>}
      {!isLoading && items.length < total && (
        <Button
          size="sm"
          variant="outline"
          onClick={loadMore}
        >
          Show older versions
        </Button>
      )}
    </div>
  );
};
