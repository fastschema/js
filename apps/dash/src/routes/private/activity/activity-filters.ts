export interface ActivityFilters {
  schema?: string;
  action?: string;
  /** The ID of the user or of the API key. */
  actor?: string;
  actor_type?: string;
  /** Days as YYYY-MM-DD, in the time zone of the browser. */
  from?: string;
  to?: string;
}

const parseDay = (day: string, offsetDays = 0): Date | undefined => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!match) return undefined;
  // The Date constructor with parts uses local time; a string would mean UTC.
  return new Date(+match[1], +match[2] - 1, +match[3] + offsetDays);
};

/** The time range that covers both days completely, as the server expects it. */
export const toTimeRange = ({
  from,
  to,
}: Pick<ActivityFilters, "from" | "to">): { from?: string; to?: string } => {
  const start = from ? parseDay(from) : undefined;
  const end = to ? parseDay(to, 1) : undefined;
  return {
    from: start?.toISOString(),
    to: end && new Date(end.getTime() - 1).toISOString(),
  };
};

export const buildActivityQuery = (
  { schema, action, actor, actor_type, from, to }: ActivityFilters,
  page: number,
  limit: number,
): string => {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  const values = {
    schema,
    action,
    actor,
    actor_type,
    ...toTimeRange({ from, to }),
  };
  for (const [key, value] of Object.entries(values)) {
    if (value) params.set(key, value);
  }
  return params.toString();
};
