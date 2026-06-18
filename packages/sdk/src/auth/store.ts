import { BrowserStore } from "./browser";
import { NodeStore } from "./node";

// An extra key parameter is added to the methods to allow storing multiple tokens
export interface AuthStore {
  getDefaultKey: () => string;
  setToken: (token: string, expires?: string, key?: string) => Promise<void>;
  getToken: (key?: string) => Promise<string | undefined>;
  clearToken: (key?: string) => Promise<void>;
  setRefreshToken: (token: string, expires?: string, key?: string) => Promise<void>;
  getRefreshToken: (key?: string) => Promise<string | undefined>;
  clearRefreshToken: (key?: string) => Promise<void>;
}

// Public delegating wrapper that picks the right backing store per runtime.
// The forwarding methods are part of the published surface, so they are kept
// explicit; `implements AuthStore` keeps them in lock-step with the interface.
export class DefaultAuthStore implements AuthStore {
  private store: AuthStore;

  constructor(defaultKey = "token") {
    if (typeof window === "undefined") {
      this.store = new NodeStore(defaultKey);
    } else {
      this.store = new BrowserStore(defaultKey);
    }
  }

  getDefaultKey(): string {
    return this.store.getDefaultKey();
  }

  setToken(token: string, expires?: string, key?: string): Promise<void> {
    return this.store.setToken(token, expires, key);
  }

  getToken(key?: string): Promise<string | undefined> {
    return this.store.getToken(key);
  }

  clearToken(key?: string): Promise<void> {
    return this.store.clearToken(key);
  }

  setRefreshToken(token: string, expires?: string, key?: string): Promise<void> {
    return this.store.setRefreshToken(token, expires, key);
  }

  getRefreshToken(key?: string): Promise<string | undefined> {
    return this.store.getRefreshToken(key);
  }

  clearRefreshToken(key?: string): Promise<void> {
    return this.store.clearRefreshToken(key);
  }
}
