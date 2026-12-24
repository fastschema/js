/**
 * @vitest-environment node
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { FastSchema } from "src";
import { logger } from "src/logger";

import type { AuthStore } from "src";

const b64url = (value: unknown) =>
  Buffer.from(JSON.stringify(value)).toString("base64url");
const jwt = (username: string) =>
  [
    b64url({ alg: "HS256", typ: "JWT" }),
    b64url({ user: { id: "1", username }, exp: 4102444800 }),
    "signature",
  ].join(".");

/** The cookies that all tabs of a browser share. */
class SharedStore implements AuthStore {
  constructor(
    public access?: string,
    public refresh?: string,
  ) {}
  getDefaultKey = () => "token";
  setToken = async (value: string) => void (this.access = value);
  getToken = async () => this.access;
  clearToken = async () => void (this.access = undefined);
  setRefreshToken = async (value: string) => void (this.refresh = value);
  getRefreshToken = async () => this.refresh;
  clearRefreshToken = async () => void (this.refresh = undefined);
}

type Handler = (init: RequestInit) => Response | Promise<Response>;
const json = (data: unknown, status = 200) =>
  Response.json(status < 400 ? { data } : { error: { message: "no" } }, {
    status,
  });

const serve = (routes: Record<string, Handler>) => {
  const fetchMock = vi.fn(async (input: unknown, init: RequestInit) => {
    const path = String(input).split("/api/")[1];
    return routes[`/${path}`]?.(init) ?? json(undefined, 404);
  });
  globalThis.fetch = fetchMock as unknown as typeof fetch;
  return (path: string) =>
    fetchMock.mock.calls.filter(([url]) => String(url).endsWith(path));
};

const headerToken = (init: RequestInit) =>
  new Headers(init.headers).get("Authorization");

describe("session", () => {
  const originalFetch = globalThis.fetch;
  beforeEach(() => {
    vi.spyOn(logger, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  describe("a refresh that another tab has done already", () => {
    const fresh = jwt("fresh");
    const content: Handler = (init) =>
      headerToken(init) === `Bearer ${fresh}`
        ? json({ id: 1 })
        : json(undefined, 401);

    it.each([503, 401])("uses the new tokens after a %i", async (status) => {
      vi.stubGlobal("navigator", {});
      const store = new SharedStore("old", "old-refresh");
      const onAuthExpired = vi.fn();
      const calls = serve({
        "/content/post/1": content,
        "/auth/token/refresh": () => {
          const update = () => {
            store.access = fresh;
            store.refresh = "fresh-refresh";
          };
          // The answer of the other tab can arrive after the 503 of this one.
          if (status === 503) setTimeout(update, 50);
          else update();
          return json(undefined, status);
        },
      });
      const fs = new FastSchema("http://api.local", {
        authStore: store,
        onAuthExpired,
      });
      await expect(fs.request().get("/content/post/1")).resolves.toEqual({
        id: 1,
      });
      expect(calls("/auth/token/refresh")).toHaveLength(1);
      expect(store.refresh).toBe("fresh-refresh");
      expect(onAuthExpired).not.toHaveBeenCalled();
    });

    it("is not repeated for an answer that arrives later", async () => {
      const store = new SharedStore("old", "old-refresh");
      const calls = serve({
        "/content/post/1": (init) => {
          store.access = fresh;
          store.refresh = "fresh-refresh";
          return content(init);
        },
        "/auth/token/refresh": () => json(undefined, 500),
      });
      const fs = new FastSchema("http://api.local", { authStore: store });
      await expect(fs.request().get("/content/post/1")).resolves.toEqual({
        id: 1,
      });
      expect(calls("/auth/token/refresh")).toHaveLength(0);
    });

    it("sends one refresh for all tabs when the browser has locks", async () => {
      let queue: Promise<unknown> = Promise.resolve();
      vi.stubGlobal("navigator", {
        locks: {
          request: (_name: string, run: () => Promise<unknown>) => {
            const next = queue.then(run);
            queue = next.catch(() => undefined);
            return next;
          },
        },
      });
      const store = new SharedStore("old", "old-refresh");
      const calls = serve({
        "/content/post/1": content,
        "/auth/token/refresh": () =>
          json({ token: fresh, refresh_token: "fresh-refresh" }),
      });
      const tabs = [1, 2].map(
        () => new FastSchema("http://api.local", { authStore: store }),
      );
      await Promise.all(
        tabs.map((tab) => tab.request().get("/content/post/1")),
      );
      expect(calls("/auth/token/refresh")).toHaveLength(1);
    });
  });

  it("logs out on the server without a refresh token, and forgets the user", async () => {
    const store = new SharedStore(jwt("root"));
    const calls = serve({
      "/auth/me": () => json({ id: "1", username: "root" }),
      "/config": () => json({ version: "1", schemas: [], resources: [] }),
      "/auth/logout": () => json(true),
    });
    const fs = new FastSchema("http://api.local", { authStore: store });
    await fs.init();
    expect(fs.state().authUser?.username).toBe("root");

    const token = store.access;
    await fs.logout();
    expect(headerToken(calls("/auth/logout")[0][1])).toBe(`Bearer ${token}`);
    expect(store.access).toBeUndefined();
    expect(fs.state().authUser).toBeUndefined();
    expect(fs.state().appConfig).toBeUndefined();
  });

  describe("init", () => {
    const start = async (routes: Record<string, Handler>) => {
      serve(routes);
      const fs = new FastSchema("http://api.local", {
        authStore: new SharedStore(jwt("root")),
      });
      await fs.init();
      return fs.state();
    };
    const me = () => json({ id: "1", username: "root" });

    it("keeps an error of the server apart from a guest", async () => {
      expect((await start({ "/auth/me": () => json(0, 401) })).error).toBe(
        undefined,
      );
      const failed = await start({ "/auth/me": () => json(0, 500) });
      expect(failed.error).toMatchObject({ status: 500 });
      const offline = await start({
        "/auth/me": () => Promise.reject(new TypeError("Failed to fetch")),
      });
      expect(offline.error?.message).toBe("Failed to fetch");
    });

    it("reports a user who may not read the configuration", async () => {
      const state = await start({
        "/auth/me": me,
        "/config": () => json(0, 403),
      });
      expect(state.authUser?.username).toBe("root");
      expect(state.error).toMatchObject({ status: 403 });
    });

    it("forgets the error when a later start works", async () => {
      let status = 500;
      serve({
        "/auth/me": () => (status === 200 ? me() : json(0, status)),
        "/config": () => json({ version: "1", schemas: [], resources: [] }),
      });
      const fs = new FastSchema("http://api.local", {
        authStore: new SharedStore(jwt("root")),
      });
      await fs.init();
      expect(fs.state().error).toBeDefined();
      status = 200;
      await fs.init();
      expect(fs.state().error).toBeUndefined();
    });
  });

  describe("a change of the own password", () => {
    const data = {
      current_password: "old-pass",
      new_password: "new-pass",
      confirm_password: "new-pass",
    };
    const change = async (answer: () => Response) => {
      const calls = serve({ "/auth/local/password/change": answer });
      const fs = new FastSchema("http://api.local", {
        authStore: new SharedStore(jwt("jane")),
      });
      return { calls, result: fs.auth().changePassword(data) };
    };

    it("sends the passwords of the signed in user", async () => {
      const { calls, result } = await change(() => json(true));
      await expect(result).resolves.toBe(true);
      const [[, init]] = calls("/auth/local/password/change");
      expect(init.method).toBe("POST");
      expect(JSON.parse(String(init.body))).toEqual(data);
      expect(headerToken(init)).toBe(`Bearer ${jwt("jane")}`);
    });

    it("reports the text and the waiting time of the server", async () => {
      const { result } = await change(() =>
        Response.json(
          { error: { message: "Too many attempts" } },
          { status: 429, headers: { "Retry-After": "30" } },
        ),
      );
      await expect(result).rejects.toMatchObject({
        message: "Too many attempts",
        status: 429,
        retryAfter: 30,
      });
    });
  });

  it.each([
    [
      "asks for a new email address",
      "/auth/local/email/change",
      (fs: FastSchema) =>
        fs.auth().changeEmail({ new_email: "a@b.co", current_password: "x" }),
      { new_email: "a@b.co", current_password: "x" },
    ],
    [
      "confirms the new email address",
      "/auth/local/email/confirm",
      (fs: FastSchema) => fs.auth().confirmEmail("t1"),
      { token: "t1" },
    ],
  ])("%s", async (_, path, send, body) => {
    const calls = serve({ [path]: () => json({ message: "ok" }) });
    const fs = new FastSchema("http://api.local", {
      authStore: new SharedStore(jwt("jane")),
    });
    await expect(send(fs)).resolves.toEqual({ message: "ok" });
    expect(JSON.parse(String(calls(path)[0][1].body))).toEqual(body);
  });

  describe("a forgotten password", () => {
    const passwords = {
      password: "new-pass",
      password_confirmation: "new-pass",
    };
    const code = { session_id: "s1", otp: "123456" };
    const recovery = { activation: "sent", session_id: "s1", expires_in: 300 };

    it.each([
      [
        "asks for a mail",
        "/auth/local/recover",
        (fs: FastSchema) => fs.auth().recover("jane@example.com"),
        { email: "jane@example.com" },
      ],
      [
        "checks a link",
        "/auth/local/recover/check",
        (fs: FastSchema) => fs.auth().recoverCheck("t1"),
        { token: "t1" },
      ],
      [
        "checks a one-time password",
        "/auth/local/recover/check",
        (fs: FastSchema) => fs.auth().recoverCheck(code),
        code,
      ],
      [
        "replaces the password with a verified session",
        "/auth/local/recover/reset",
        (fs: FastSchema) =>
          fs.auth().resetPassword({ session_id: "s1", ...passwords }),
        { session_id: "s1", ...passwords },
      ],
    ])("%s", async (_, path, send, body) => {
      const calls = serve({ [path]: () => json(recovery) });
      const fs = new FastSchema("http://api.local", {
        authStore: new SharedStore(),
      });
      await expect(send(fs)).resolves.toEqual(recovery);
      const [[, init]] = calls(path);
      expect(init.method).toBe("POST");
      expect(JSON.parse(String(init.body))).toEqual(body);
    });
  });
});
