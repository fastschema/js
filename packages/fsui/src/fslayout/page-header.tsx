import { CircleAlert, LoaderIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

import { usePageInfo } from "./store";

import type { SaveState } from "./store";

const SaveStateBadge = ({
  state,
  hasUnsavedChanges,
}: {
  state?: SaveState;
  hasUnsavedChanges?: boolean;
}) => {
  const resolved: SaveState | undefined =
    state ?? (hasUnsavedChanges ? "dirty" : undefined);

  if (resolved === "saving") {
    return (
      <Badge
        variant="outline"
        className="text-muted-foreground select-none"
      >
        <LoaderIcon className="mr-1 inline-block size-3.5 animate-spin align-middle" />
        Saving
      </Badge>
    );
  }

  if (resolved === "dirty") {
    // Amber, not red: a pending edit is a warning, and red is reserved for the
    // validation errors that can sit in the same viewport.
    return (
      <Badge
        variant="outline"
        className="border-warning/40 bg-warning/15 text-warning-foreground dark:text-warning select-none"
      >
        <CircleAlert className="mr-1 inline-block size-3.5 align-middle" />
        Unsaved changes
      </Badge>
    );
  }

  if (resolved === "saved") {
    return (
      <Badge
        variant="outline"
        className="text-muted-foreground select-none"
      >
        Saved
      </Badge>
    );
  }

  return null;
};

const Subtitle = ({ text }: { text: string }) => (
  <p className="text-muted-foreground truncate text-xs">{text}</p>
);

/**
 * Sticky page header: the page title, an optional meta line, and the page's
 * action cluster. Condenses to a single row once the chrome bar scrolls away.
 */
export const PageHeader = ({ isCondensed }: { isCondensed?: boolean }) => {
  const { title, subtitle, metaItems, actions, hasUnsavedChanges, saveState } =
    usePageInfo();
  // One detail line under the title, never two: a page that publishes a meta
  // line has already said the more specific thing.
  const detail = metaItems ?? (subtitle ? <Subtitle text={subtitle} /> : null);
  const showDetail = !isCondensed && detail !== null;

  return (
    <header
      data-slot="page-header"
      className={cn(
        // A tinted band separates the title from the white content area without
        // a heavy rule; the border only has to hint at the edge. The fill is
        // opaque: a translucent, blurred bar reads as depth in a flat design.
        "bg-surface-header border-border/50 sticky top-0 z-30 flex shrink-0 items-center gap-3 border-b px-6",
        "transition-[height] duration-150 motion-reduce:transition-none",
        isCondensed ? "h-12" : "h-18",
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1">
        <h1
          title={title}
          className={cn(
            "truncate font-semibold tracking-tight",
            isCondensed ? "text-sm" : "text-xl",
          )}
        >
          {title}
        </h1>
        {showDetail && <div className="min-w-0">{detail}</div>}
      </div>
      <div className="flex shrink-0 items-center gap-2 text-sm">
        <SaveStateBadge
          state={saveState}
          hasUnsavedChanges={hasUnsavedChanges}
        />
        {actions}
      </div>
    </header>
  );
};
