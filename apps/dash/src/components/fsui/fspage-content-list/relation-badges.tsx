import { Badge } from "@/components/ui/badge";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

import type { ReactNode } from "react";

export interface RelationBadgesProps {
  /** Already rendered badges or thumbnails, in display order. */
  items: ReactNode[];
  /** How many of them the cell shows before "+2". */
  limit: number;
}

/**
 * Shows the first related items on one line, so all rows have the same height.
 * The other ones open on a click.
 */
export const RelationBadges = ({ items, limit }: RelationBadgesProps) => {
  if (items.length === 0) {
    return null;
  }

  const visible = items.slice(0, limit);
  const overflow = items.slice(limit);

  return (
    <div className="flex max-w-full min-w-0 items-center gap-1">
      {visible}
      {overflow.length > 0 && (
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="shrink-0"
              aria-label={`Show ${overflow.length} more`}
              onClick={(event) => event.stopPropagation()}
            >
              <Badge
                variant="outline"
                className="cursor-pointer"
              >
                +{overflow.length}
              </Badge>
            </button>
          </PopoverTrigger>
          <PopoverContent
            align="start"
            className="flex w-auto max-w-64 flex-wrap gap-1"
          >
            {overflow}
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
};
