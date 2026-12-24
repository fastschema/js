import { randomUUID } from "node:crypto";

import { request } from "@playwright/test";

import { test as base } from "./auth.fixture";

const apiBase = process.env.VITE_BASE_API_URL ?? "http://localhost:8000";

type Field = { type: string; name: string } & Record<string, unknown>;

export interface Api {
  call: <T = any>(method: string, path: string, data?: unknown) => Promise<T>;
  /** The response body as text, for numbers that JSON.parse would round. */
  text: (path: string) => Promise<string>;
  /** Creates a schema. It gets a unique name and is deleted after the test. */
  schema: (fields: Field[], extra?: Record<string, unknown>) => Promise<string>;
  /** Also deletes a schema after the test that the test itself creates. */
  cleanUp: (schema: string) => void;
}

/** Talks to the server directly, to prepare a test and to check its result. */
export const test = base.extend<{ api: Api }>({
  api: async ({}, use) => {
    const ctx = await request.newContext({ baseURL: apiBase });
    const login = await ctx.post("/api/auth/local/login", {
      data: { login: "admin", password: "123" },
    });
    const { token } = (await login.json()).data;
    const headers = { Authorization: `Bearer ${token}` };
    const send = async (method: string, path: string, data?: unknown) => {
      const response = await ctx.fetch(`/api${path}`, {
        method,
        headers: { ...headers, "Content-Type": "application/json" },
        // A string is sent as it is.
        data: typeof data === "string" ? Buffer.from(data) : data,
      });
      if (!response.ok()) {
        throw new Error(`${method} ${path}: ${await response.text()}`);
      }
      return response;
    };
    const created: string[] = [];

    await use({
      call: async (method, path, data) =>
        (await (await send(method, path, data)).json()).data,
      text: async (path) => (await send("GET", path)).text(),
      schema: async (fields, extra = {}) => {
        const name = String(extra.name ?? `t${randomUUID().slice(0, 8)}`);
        await send("POST", "/schema", {
          name,
          namespace: `${name}s`,
          label_field: fields[0].name,
          fields: fields.map((f) => ({ label: f.name, optional: true, ...f })),
          ...extra,
        });
        created.push(name);
        return name;
      },
      cleanUp: (schema) => created.push(schema),
    });

    for (const name of created) {
      await ctx.delete(`/api/schema/${name}`, { headers });
    }
    await ctx.dispose();
  },
});

export { expect } from "@playwright/test";
