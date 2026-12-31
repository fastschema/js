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
  answer = () => Response.json({ data: { id: "b1", state: "running" } });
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

const backups = () => new FastSchema("http://localhost:8000").backups();

describe("backups", () => {
  it("uses the routes of the server", async () => {
    await backups().list();
    await expect(backups().create("a long passphrase")).resolves.toMatchObject({
      state: "running",
    });
    await backups().get("b1");
    await backups().delete("../user/1");

    expect(calls).toStrictEqual([
      ["GET", "/backup", undefined],
      ["POST", "/backup", { passphrase: "a long passphrase" }],
      ["GET", "/backup/b1", undefined],
      ["DELETE", "/backup/..%2Fuser%2F1", undefined],
    ]);
  });

  it("returns the file as it is", async () => {
    answer = () => new Response(new Uint8Array([0, 255]));
    const file = await (await backups().download("b1")).arrayBuffer();
    expect(new Uint8Array(file)).toStrictEqual(new Uint8Array([0, 255]));
    expect(calls).toStrictEqual([["GET", "/backup/b1/download", undefined]]);
    expect(backups().downloadUrl("a/b")).toBe(`${API}/backup/a%2Fb/download`);
  });

  it("passes on the error of the server", async () => {
    const message = "The backup is not complete";
    answer = () => Response.json({ error: { message } }, { status: 409 });
    const error = await backups()
      .download("b1")
      .catch((error_: unknown) => error_);
    expect(error).toBeInstanceOf(FsRequestError);
    expect(error).toMatchObject({ status: 409, message });

    answer = () => new Response("<html>", { status: 502, statusText: "Bad" });
    await expect(backups().download("b1")).rejects.toThrow("Bad");
  });
});
