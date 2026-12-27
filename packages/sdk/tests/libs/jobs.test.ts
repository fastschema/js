/**
 * @vitest-environment node
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { FastSchema, FsRequestError } from "src";

const API = "http://localhost:8000/api";
const originalFetch = globalThis.fetch;

let calls: [string, string][] = [];
let answer: () => Response;

beforeEach(() => {
  calls = [];
  answer = () => Response.json({ data: { name: "clean-up", running: true } });
  globalThis.fetch = vi.fn(async (url: unknown, init: RequestInit) => {
    calls.push([init.method ?? "GET", String(url).replace(API, "")]);
    return answer();
  }) as unknown as typeof fetch;
});
afterEach(() => {
  globalThis.fetch = originalFetch;
});

const jobs = () => new FastSchema("http://localhost:8000").jobs();

describe("jobs", () => {
  it("uses the routes of the server", async () => {
    await jobs().list();
    await expect(jobs().run("hello", "clean-up")).resolves.toMatchObject({
      running: true,
    });
    await jobs().run("../my plugin", "a");
    expect(calls).toStrictEqual([
      ["GET", "/plugin/job"],
      ["POST", "/plugin/job/hello/clean-up/run"],
      ["POST", "/plugin/job/..%2Fmy%20plugin/a/run"],
    ]);
  });

  it("passes on the error of the server", async () => {
    const message = "The job runs already";
    answer = () => Response.json({ error: { message } }, { status: 409 });
    const error = await jobs()
      .run("hello", "clean-up")
      .catch((error_: unknown) => error_);
    expect(error).toBeInstanceOf(FsRequestError);
    expect(error).toMatchObject({ status: 409, message });
  });
});
