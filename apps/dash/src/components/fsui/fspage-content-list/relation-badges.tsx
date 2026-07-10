import { Badge } from "@/components/ui/badge";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

import type { ReactNode } from "react";

const VISIBLE_LIMIT = 3;

export interface RelationBadgesProps {
  /** Already rendered badges or thumbnails, in display order. */
  items: ReactNode[];
}

/**
 * Caps how many related items a cell renders. An uncapped list lets a record
 * with fifty tags blow out the row height of the whole table.
 */
export const RelationBadges = ({ items }: RelationBadgesProps) => {
  if (items.length === 0) {
    return null;
  }

  const visible = items.slice(0, VISIBLE_LIMIT);
  const overflow = items.slice(VISIBLE_LIMIT);

  return (
    <div className="flex max-w-full flex-wrap items-center gap-1">
      {visible}
      {overflow.length > 0 && (
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label={`Show ${overflow.length} more`}
              onClick={(event) => event.stopPropagation()}
            >
              <Badge
                variant="outline"
                className="cursor-pointer"
              >
                +{overflow.length} more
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
