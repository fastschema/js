/**
 * @vitest-environment node
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { FastSchema, FsRequestError } from "src";

const API = "http://localhost:8000/api";
const originalFetch = globalThis.fetch;

let calls: [string, string, unknown][] = [];
let answer: () => Response;

beforeEach(() => {
  calls = [];
  answer = () => Response.json({ data: { id: "w1", secret: "whsec_x" } });
  globalThis.fetch = vi.fn(async (url: unknown, init: RequestInit) => {
    calls.push([
      init.method ?? "GET",
      String(url).replace(API, ""),
      typeof init.body === "string" ? JSON.parse(init.body) : undefined,
    ]);
    return answer();
  }) as unknown as typeof fetch;
});
afterEach(() => {
  globalThis.fetch = originalFetch;
});

const webhooks = () => new FastSchema("http://localhost:8000").webhooks();

describe("webhooks", () => {
  it("uses the routes of the server", async () => {
    const data = {
      name: "Index",
      url: "https://example.com",
      schemas: ["*"],
      events: ["content.create" as const],
    };
    await webhooks().list();
    await expect(webhooks().create(data)).resolves.toMatchObject({
      secret: "whsec_x",
    });
    await webhooks().update("w1", { active: false });
    await webhooks().rotate("w1");
    await webhooks().test("w1");
    await webhooks().delete("w1");
    await webhooks().delivery("d1");
    await webhooks().resend("d1");

    expect(calls).toStrictEqual([
      ["GET", "/webhook", undefined],
      ["POST", "/webhook", data],
      ["PUT", "/webhook/w1", { active: false }],
      ["POST", "/webhook/w1/rotate", undefined],
      ["POST", "/webhook/w1/test", undefined],
      ["DELETE", "/webhook/w1", undefined],
      ["GET", "/webhook/delivery/d1", undefined],
      ["POST", "/webhook/delivery/d1/resend", undefined],
    ]);
  });

  it("filters the deliveries", async () => {
    await webhooks().deliveries();
    await webhooks().deliveries({
      webhook: "w1",
      status: "failed",
      page: 2,
      limit: undefined,
    });
    expect(calls.map(([, path]) => path)).toStrictEqual([
      "/webhook/delivery",
      "/webhook/delivery?webhook=w1&status=failed&page=2",
    ]);
  });

  it("keeps an ID inside its part of the path", async () => {
    await webhooks().delete("../user/1");
    await webhooks().resend("a/b");
    expect(calls.map(([, path]) => path)).toStrictEqual([
      "/webhook/..%2Fuser%2F1",
      "/webhook/delivery/a%2Fb/resend",
    ]);
  });

  it("passes on the error of the server", async () => {
    const message = "Webhooks are turned off";
    answer = () => Response.json({ error: { message } }, { status: 403 });
    const error = await webhooks()
      .list()
      .catch((error_: unknown) => error_);
    expect(error).toBeInstanceOf(FsRequestError);
    expect(error).toMatchObject({ status: 403, message });
  });
});
