import { XIcon } from "lucide-react";

import { Button } from "@/components/ui/button";

import type { ReactNode } from "react";

export interface FsTableSelectionBarProps {
  count: number;
  onClear: () => void;
  /** Bulk actions that operate on the current selection. */
  actions?: ReactNode;
}

/**
 * Pinned to the bottom of the viewport rather than to the table, so it stays
 * reachable while the page scrolls, and never shifts the rows beneath it.
 */
export const FsTableSelectionBar = ({
  count,
  onClear,
  actions,
}: FsTableSelectionBarProps) => {
  if (count === 0) {
    return null;
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
      <div
        role="status"
        className="bg-popover text-popover-foreground pointer-events-auto flex items-center gap-3 rounded-full border py-2 pr-2 pl-4 shadow-lg"
      >
        <span className="text-sm font-medium">
          {count} selected
        </span>
        {actions}
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={onClear}
        >
          <XIcon className="size-3.5" />
          Clear
        </Button>
      </div>
    </div>
  );
};
