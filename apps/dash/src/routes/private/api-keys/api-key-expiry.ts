const DAY_MS = 24 * 60 * 60 * 1000;
const PRESETS = [30, 90, 365];
const DEFAULT_DAYS = 90;

/** The number of days to choose from, up to the most that the server allows. */
export const expiryPresets = (maxDays: number): number[] => [
  ...PRESETS.filter((days) => days < maxDays),
  maxDays,
];

export const defaultExpiryDays = (maxDays: number): number =>
  Math.min(DEFAULT_DAYS, maxDays);

export const inDays = (days: number, now = new Date()): Date =>
  new Date(now.getTime() + days * DAY_MS);

/** The value of a date input, in the time zone of the browser. */
export const toDateInput = (date: Date): string =>
  [
    String(date.getFullYear()).padStart(4, "0"),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");

/** The last second of the day, so that the key works on the chosen day. */
export const endOfDay = (day: string): Date | undefined => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  // The Date constructor with parts uses local time; a string would mean UTC.
  return match
    ? new Date(+match[1], +match[2] - 1, +match[3], 23, 59, 59)
    : undefined;
};
