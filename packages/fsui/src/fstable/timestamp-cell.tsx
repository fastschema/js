import { Time } from "@/components/fsui/fscommon";

export interface TimestampCellProps {
  value?: string | null;
}

/**
 * Compact date for table cells. A full timestamp is long enough to force a
 * column wide enough to push real content off screen, so the exact value lives
 * in the tooltip and the cell shows only the day.
 */
export const TimestampCell = ({ value }: TimestampCellProps) => (
  <Time
    value={value}
    fallback={<span className="text-muted-foreground">-</span>}
    className="text-muted-foreground text-xs whitespace-nowrap tabular-nums"
  />
);
