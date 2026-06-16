import { DefaultAuthStore, FastSchema, FsRequest } from "src";

import system_schemas from "./system_schemas.json";
import user_schemas from "./user_schemas.json";

import type { FastSchemaOptions, SchemaDefinition } from "src";

export interface Tag {
  id?: number;
  name: string;
  description?: string;
}

export const systemSchemas = system_schemas as unknown as Record<
  string,
  SchemaDefinition
>;
export const userSchemas = user_schemas as unknown as Record<
  string,
  SchemaDefinition
>;

export type FsTestOptions = FastSchemaOptions & {
  appUrl?: string;
  skipLogin?: boolean;
  onStart?: (fs: FastSchema) => Promise<void>;
};

export const cleanup = async (fs: FastSchema) => {
  try {
    await fs.schemas().delete("tag");
    await fs.schemas().delete("blog");
    // eslint-disable-next-line @typescript-eslint/no-use-before-define
    await waitServerReady(fs);
  } catch {
    /* empty */
  }
};

export const waitServerReady = async (fs: FastSchema) => {
  while (true) {
    try {
      await fs.init();
      return true;
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error(error);
    }
    await new Promise((r) => setTimeout(r, 100));
  }
};

export const createTestFs = async (opts?: FsTestOptions) => {
  opts = opts ?? {};
  const appUrl = opts.appUrl ?? "http://127.0.0.1:8000";
  const authStore = new DefaultAuthStore();
  const request =
    opts?.request ??
    new FsRequest(appUrl, {
      getAuthToken: () => authStore.getToken(),
    });
  const fs = new FastSchema(appUrl, {
    authStore,
    authKey: "authKey" in opts ? opts.authKey : undefined,
    request,
  });

  if (!opts.skipLogin) {
    await fs.auth().login("local", { login: "admin", password: "123" });
    await fs.init();
  }

  await opts?.onStart?.(fs);

  return fs;
};

export const clearCookies = () => {
  if (typeof document !== "undefined") {
    for (const cookie of document.cookie.split(";")) {
      document.cookie = cookie
        .replace(/^ +/, "")
        .replace(/=.*/, `=;expires=${new Date(0).toUTCString()}`);
    }
    window.localStorage.clear();
  }
};

export const createUserToken = (email: string): string => {
  const data = {
    exp: 1720444734,
    user: {
      id: 1,
      username: email,
      email,
      active: true,
    },
  };

  // eslint-disable-next-line @typescript-eslint/no-use-before-define
  return createJWTToken(data);
};

export const createJWTToken = (data: unknown): string => {
  const dataStr = JSON.stringify(data);
  const dataBase64 = btoa(dataStr);
  const header = {
    alg: "HS256",
    typ: "JWT",
  };
  const headerStr = JSON.stringify(header);
  const headerBase64 = btoa(headerStr);
  const signature = "signature";
  return `${headerBase64}.${dataBase64}.${signature}`;
};

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
