export interface TimestampCellProps {
  value?: string | null;
}

/**
 * Compact date for table cells. A full timestamp is long enough to force a
 * column wide enough to push real content off screen, so the exact value lives
 * in the tooltip and the cell shows only the day.
 */
export const TimestampCell = ({ value }: TimestampCellProps) => {
  if (!value) {
    return <span className="text-muted-foreground">-</span>;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return <span className="text-muted-foreground">-</span>;
  }

  return (
    <span
      title={date.toLocaleString()}
      className="text-muted-foreground text-xs whitespace-nowrap tabular-nums"
    >
      {date.toLocaleDateString(undefined, {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })}
    </span>
  );
};
