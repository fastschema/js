/** The path that the server serves the dashboard under. */
export const DASH_BASE_PATH = "/dash";

/**
 * A path inside the dashboard that is safe to open after the login. The value
 * comes from the URL, so it must not lead to another site or run a script.
 */
export const safeRedirect = (redirect?: string): string =>
  redirect && /^\/(?![/\\])/.test(redirect) ? redirect : "/";

/** The login page, which returns to the given page afterwards. */
export const loginUrl = ({
  pathname,
  search,
  hash,
}: Pick<Location, "pathname" | "search" | "hash">): string => {
  const path = pathname.startsWith(DASH_BASE_PATH)
    ? pathname.slice(DASH_BASE_PATH.length)
    : pathname;
  const page = `${path || "/"}${search}${hash}`;
  return page === "/"
    ? `${DASH_BASE_PATH}/login`
    : `${DASH_BASE_PATH}/login?redirect=${encodeURIComponent(page)}`;
};
