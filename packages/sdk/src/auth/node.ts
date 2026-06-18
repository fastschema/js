import { BaseAuthStore } from "./base";

interface TokenEntry {
  token: string;
  expiresAt?: number; // Unix timestamp in milliseconds
}

/**
 * NodeStore provides an in-memory authentication token store for Node.js environments.
 *
 * Unlike browser environments where tokens can be stored in cookies, Node.js requires
 * an alternative storage mechanism. This implementation uses a simple in-memory map
 * to store tokens by key with TTL (time-to-live) support.
 *
 * The key parameter in each method enables multi-tenant scenarios where a single Node.js
 * process may handle authentication for multiple users or sessions simultaneously.
 * Each user/session can have its own isolated token storage using a unique key.
 *
 * @internal Selected automatically by {@link DefaultAuthStore}; not intended for
 * direct construction. Kept exported for backward compatibility — scheduled to
 * become non-public in the next major.
 * @deprecated
 */
export class NodeStore extends BaseAuthStore {
  private store: Record<string, TokenEntry | undefined> = {};

  setToken(token: string, expires?: string, key?: string): Promise<void> {
    const storeKey = key ?? this.defaultKey;
    const expiresAt = expires ? new Date(expires).getTime() : undefined;
    this.store[storeKey] = { token, expiresAt };
    return Promise.resolve();
  }

  getToken(key?: string): Promise<string | undefined> {
    const storeKey = key ?? this.defaultKey;
    const entry = this.store[storeKey];
    if (!entry) {
      return Promise.resolve(undefined);
    }
    // Check if token has expired
    if (entry.expiresAt && Date.now() >= entry.expiresAt) {
      this.store[storeKey] = undefined;
      return Promise.resolve(undefined);
    }
    return Promise.resolve(entry.token);
  }

  clearToken(key?: string): Promise<void> {
    this.store[key ?? this.defaultKey] = undefined;
    return Promise.resolve();
  }

  setRefreshToken(token: string, expires?: string, key?: string): Promise<void> {
    const refreshKey = `${key ?? this.defaultKey}_refresh`;
    const expiresAt = expires ? new Date(expires).getTime() : undefined;
    this.store[refreshKey] = { token, expiresAt };
    return Promise.resolve();
  }

  getRefreshToken(key?: string): Promise<string | undefined> {
    const refreshKey = `${key ?? this.defaultKey}_refresh`;
    const entry = this.store[refreshKey];
    if (!entry) {
      return Promise.resolve(undefined);
    }
    // Check if refresh token has expired
    if (entry.expiresAt && Date.now() >= entry.expiresAt) {
      this.store[refreshKey] = undefined;
      return Promise.resolve(undefined);
    }
    return Promise.resolve(entry.token);
  }

  clearRefreshToken(key?: string): Promise<void> {
    const refreshKey = `${key ?? this.defaultKey}_refresh`;
    this.store[refreshKey] = undefined;
    return Promise.resolve();
  }
}
