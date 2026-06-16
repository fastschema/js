import Cookies from "js-cookie";

import { BaseAuthStore } from "./base";

// In browser environment, we can use cookies to store the token
export class BrowserStore extends BaseAuthStore {
  private cookie = Cookies;

  setToken(token: string, expires?: string, key?: string): Promise<void> {
    // Calculate expiry in days from the expires date string
    let expiryDays = 1; // Default fallback
    if (expires) {
      const expiresDate = new Date(expires);
      const now = new Date();
      const diffMs = expiresDate.getTime() - now.getTime();
      expiryDays = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
    }
    this.cookie.set(key ?? this.defaultKey, token, { expires: expiryDays });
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
    // Calculate expiry in days from the expires date string
    let expiryDays = 7; // Default fallback
    if (expires) {
      const expiresDate = new Date(expires);
      const now = new Date();
      const diffMs = expiresDate.getTime() - now.getTime();
      expiryDays = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
    }
    this.cookie.set(refreshKey, token, { expires: expiryDays });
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
