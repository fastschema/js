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

export class BaseAuthStore {
  constructor(protected defaultKey: string) {}

  getDefaultKey(): string {
    return this.defaultKey;
  }
}

if (typeof atob === "undefined" && typeof global !== "undefined") {
  global.atob = (b) => Buffer.from(b).toString("base64");
}

export default atob;

export const parseUserInfo = (token: string): AuthData => {
  const decodedHeader = jwtDecode<AuthData>(token, { header: true });
  const decodedPayload = jwtDecode<AuthData>(token);
  return {
    ...decodedPayload,
    alg: decodedHeader.alg,
    typ: decodedHeader.typ,
  };
};
