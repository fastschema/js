import { formatDistanceToNow } from "date-fns";

import type { ComponentProps, ReactNode } from "react";

type DateValue = string | Date | null | undefined;

// The interface is in English, so are the dates: in the form of the region for
// an English browser, else in the American form.
const locale =
  typeof navigator !== "undefined" && navigator.language?.startsWith("en")
    ? navigator.language
    : "en-US";

const parse = (value: DateValue): Date | null => {
  if (!value) return null;
  const date = new Date(value);
  // The server writes a missing time as year 1.
  return Number.isNaN(date.getTime()) || date.getUTCFullYear() <= 1
    ? null
    : date;
};

const format = (value: DateValue, options: Intl.DateTimeFormatOptions) =>
  parse(value)?.toLocaleString(locale, options) ?? "";

/**
 * Props for a calendar: it opens at the selected date. By itself it opens at
 * the current month and ends with the current year.
 */
export const calendarMonths = (selected?: Date) => {
  const start = new Date(1900, 0);
  const end = new Date(new Date().getFullYear() + 50, 11);
  return {
    defaultMonth: selected,
    startMonth: selected && selected < start ? selected : start,
    endMonth: selected && selected > end ? selected : end,
  };
};

/** "Apr 5, 2026" */
export const formatDate = (value: DateValue): string =>
  format(value, { dateStyle: "medium" });

/** "Apr 5, 2026, 12:30:15 PM" */
export const formatDateTime = (value: DateValue): string =>
  format(value, { dateStyle: "medium", timeStyle: "medium" });

/** "about 2 hours ago" */
export const formatRelative = (value: DateValue): string => {
  const date = parse(value);
  return date ? formatDistanceToNow(date, { addSuffix: true }) : "";
};

const formats = {
  date: formatDate,
  datetime: formatDateTime,
  relative: formatRelative,
};

export interface TimeProps
  extends Omit<ComponentProps<"time">, "dateTime" | "title"> {
  value: DateValue;
  format?: keyof typeof formats;
  /** Shown when there is no date. */
  fallback?: ReactNode;
}

/** A date for the reader, with the full time and its zone as tooltip. */
export const Time = ({
  value,
  format: name = "date",
  fallback = null,
  ...props
}: TimeProps) => {
  const date = parse(value);
  if (!date) return fallback;

  return (
    <time
      {...props}
      dateTime={date.toISOString()}
      title={format(date, { dateStyle: "medium", timeStyle: "long" })}
    >
      {formats[name](date)}
    </time>
  );
};
