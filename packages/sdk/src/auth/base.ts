import { jwtDecode } from "jwt-decode";

import type { User } from "../types";

export interface AuthData {
  alg: string;
  typ: string;
  exp: number;
  user: User;
  token: string;
  expires: string;
  refresh_token?: string;
  refresh_token_expires?: string;
}

/**
 * @internal Base class for the runtime-specific stores. Consumers should use
 * {@link DefaultAuthStore}, which selects the right backing store automatically.
 * Kept exported for backward compatibility — scheduled to become non-public in
 * the next major.
 * @deprecated
 */
export class BaseAuthStore {
  constructor(protected defaultKey: string) {}

  getDefaultKey(): string {
    return this.defaultKey;
  }
}

export const parseUserInfo = (token: string): AuthData => {
  const decodedHeader = jwtDecode<AuthData>(token, { header: true });
  const decodedPayload = jwtDecode<AuthData>(token);
  return {
    ...decodedPayload,
    alg: decodedHeader.alg,
    typ: decodedHeader.typ,
  };
};
