import Cookies from "js-cookie";

import { BaseAuthStore } from "./base";

const MS_PER_DAY = 1000 * 60 * 60 * 24;

const cookieAttributes = (expires: number): Cookies.CookieAttributes => ({
  expires,
  sameSite: "lax",
  secure: globalThis.location?.protocol === "https:",
});

/**
 * Whole days from now until `expires` (rounded up, min 1). Falls back to
 * `fallbackDays` when no expiry date is supplied — js-cookie expects a day count.
 */
const daysUntil = (expires: string | undefined, fallbackDays: number): number => {
  if (!expires) {
    return fallbackDays;
  }
  const diffMs = new Date(expires).getTime() - Date.now();
  return Math.max(1, Math.ceil(diffMs / MS_PER_DAY));
};

/**
 * Cookie-backed token store used in browser environments.
 *
 * @internal Selected automatically by {@link DefaultAuthStore}; not intended for
 * direct construction. Kept exported for backward compatibility — scheduled to
 * become non-public in the next major.
 * @deprecated
 */
export class BrowserStore extends BaseAuthStore {
  private cookie = Cookies;

  setToken(token: string, expires?: string, key?: string): Promise<void> {
    this.cookie.set(
      key ?? this.defaultKey,
      token,
      cookieAttributes(daysUntil(expires, 1)),
    );
    return Promise.resolve();
  }

  getToken(key?: string): Promise<string | undefined> {
    return Promise.resolve(this.cookie.get(key ?? this.defaultKey));
  }

  clearToken(key?: string): Promise<void> {
    this.cookie.remove(key ?? this.defaultKey);
    return Promise.resolve();
  }

  setRefreshToken(token: string, expires?: string, key?: string): Promise<void> {
    const refreshKey = `${key ?? this.defaultKey}_refresh`;
    this.cookie.set(refreshKey, token, cookieAttributes(daysUntil(expires, 7)));
    return Promise.resolve();
  }

  getRefreshToken(key?: string): Promise<string | undefined> {
    const refreshKey = `${key ?? this.defaultKey}_refresh`;
    return Promise.resolve(this.cookie.get(refreshKey));
  }

  clearRefreshToken(key?: string): Promise<void> {
    const refreshKey = `${key ?? this.defaultKey}_refresh`;
    this.cookie.remove(refreshKey);
    return Promise.resolve();
  }
}
