/**
 * @vitest-environment node
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DefaultAuthStore, FastSchema, FsRequest, FsRequestError } from "src";
import { logger } from "src/logger";

import type { ApiKey, FastSchemaOptions } from "src";

const KEY = `fsk_abcdefghijkl_${"A".repeat(43)}`;
const URL_BASE = "http://localhost:8000";

type Call = { url: string; init: RequestInit };
let calls: Call[] = [];
let answer: (url: string) => Response;
const originalFetch = globalThis.fetch;

const json = (data: unknown) => Response.json({ data });
const failure = (status: number, message: string) =>
  Response.json({ error: { code: String(status), message } }, { status });
const header = (call: Call, name: string) =>
  new Headers(call.init.headers).get(name);
const paths = () => calls.map(({ url }) => url.replace(`${URL_BASE}/api`, ""));

beforeEach(() => {
  calls = [];
  answer = () => json(null);
  vi.spyOn(logger, "error").mockImplementation(() => {});
  globalThis.fetch = vi.fn(async (url: unknown, init: RequestInit) => {
    calls.push({ url: String(url), init });
    return answer(String(url));
  }) as unknown as typeof fetch;
});
afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe("a client with an API key", () => {
  it("sends the key and loads the configuration without a user", async () => {
    answer = (url) =>
      url.endsWith("/config")
        ? json({ version: "1", resources: [], schemas: [{ name: "post" }] })
        : json({ name: "Site" });
    const fs = new FastSchema(URL_BASE, { apiKey: KEY });
    await fs.init();

    expect(paths().sort()).toStrictEqual(["/config", "/config/brand"]);
    expect(calls.map((call) => header(call, "Authorization"))).toStrictEqual([
      `Bearer ${KEY}`,
      `Bearer ${KEY}`,
    ]);
    expect(fs.state().error).toBeUndefined();
    expect(fs.state().authUser).toBeUndefined();
    expect(fs.schema("post", { strict: true })).toBeDefined();
    await expect(fs.auth().user()).resolves.toBeUndefined();
  });

  it("keeps the error when the key is refused, and does not refresh", async () => {
    answer = () => failure(401, "The API key is not valid");
    const onAuthExpired = vi.fn();
    const fs = new FastSchema(URL_BASE, { apiKey: KEY, onAuthExpired });
    await fs.init();

    expect(fs.state().error).toBeInstanceOf(FsRequestError);
    expect(fs.state().error?.message).toBe("The API key is not valid");
    await expect(fs.schema("post").get()).rejects.toThrow(
      "The API key is not valid",
    );
    expect(calls).toHaveLength(3);
    expect(onAuthExpired).not.toHaveBeenCalled();
  });

  it("can use the other header, but never a cookie", async () => {
    const options = { apiKey: KEY, authCookieName: "token" };
    await new FastSchema(URL_BASE, options).request().get("/a");
    await new FastSchema(URL_BASE, {
      ...options,
      authUseXAuthTokenHeader: true,
    })
      .request()
      .get("/b");

    expect(calls.map((call) => header(call, "Cookie"))).toStrictEqual([
      null,
      null,
    ]);
    expect(header(calls[0], "Authorization")).toBe(`Bearer ${KEY}`);
    expect(header(calls[1], "X-Auth-Token")).toBe(KEY);
  });

  it("still sends the key after a logout", async () => {
    const fs = new FastSchema(URL_BASE, { apiKey: KEY });
    await fs.logout();
    expect(calls).toHaveLength(0);
    await fs.request().get("/a");
    expect(header(calls[0], "Authorization")).toBe(`Bearer ${KEY}`);
  });

  it("is refused together with options that also choose the token", () => {
    const request = new FsRequest(URL_BASE, {
      getAuthToken: async () => undefined,
    });
    const invalid: FastSchemaOptions[] = [
      { apiKey: KEY, request },
      { apiKey: KEY, authStore: new DefaultAuthStore() },
      { apiKey: "" },
    ];
    for (const options of invalid) {
      expect(() => new FastSchema(URL_BASE, options)).toThrow(/apiKey/);
    }
  });
});

describe("the management of API keys", () => {
  const key = { id: "1", name: "CI", status: "active" } as ApiKey;

  it("lists the keys", async () => {
    const list = { total: 1, max_lifetime: 365, items: [key] };
    answer = () => json(list);
    const keys = new FastSchema(URL_BASE).apiKeys();
    await expect(keys.list()).resolves.toStrictEqual(list);
    await keys.list({ page: 2, limit: 50 });
    expect(paths()).toStrictEqual(["/api-key", "/api-key?page=2&limit=50"]);
  });

  it("creates a key, with a date or the default of the server", async () => {
    answer = () => json({ ...key, key: KEY });
    const keys = new FastSchema(URL_BASE).apiKeys();
    const created = await keys.create({ name: "CI", role_ids: ["r"] });
    await keys.create({
      name: "CI",
      role_ids: ["r"],
      expires_at: new Date("2027-01-31T00:00:00Z"),
    });

    expect(created.key).toBe(KEY);
    expect(calls.map(({ init }) => [init.method, init.body])).toStrictEqual([
      ["POST", '{"name":"CI","role_ids":["r"]}'],
      [
        "POST",
        '{"name":"CI","role_ids":["r"],"expires_at":"2027-01-31T00:00:00.000Z"}',
      ],
    ]);
  });

  it("revokes a key", async () => {
    answer = () => json({ ...key, status: "revoked" });
    const revoked = await new FastSchema(URL_BASE).apiKeys().revoke("a/b");
    expect(revoked.status).toBe("revoked");
    expect(calls[0].init.method).toBe("DELETE");
    expect(paths()).toStrictEqual(["/api-key/a%2Fb"]);
  });
});
