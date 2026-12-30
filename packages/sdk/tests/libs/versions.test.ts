/**
 * @vitest-environment node
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  FastSchema,
  FsRequestError,
  getVersionConflict,
  Schema,
  schemaDefinitionDefaultValues,
} from "src";

const API = "http://localhost:8000/api";
const originalFetch = globalThis.fetch;

let calls: string[] = [];
let answer: () => Response;

beforeEach(() => {
  calls = [];
  answer = () => Response.json({ data: { id: "p1" } });
  globalThis.fetch = vi.fn(async (url: unknown, init: RequestInit) => {
    calls.push(`${init.method} ${String(url).replace(API, "")}`);
    return answer();
  }) as unknown as typeof fetch;
});
afterEach(() => {
  globalThis.fetch = originalFetch;
});

const post = () =>
  new Schema(new FastSchema("http://localhost:8000"), {
    ...schemaDefinitionDefaultValues,
    name: "post",
    versions: {},
  });

describe("versions", () => {
  it("deletes only the version that was loaded", async () => {
    await post().delete("p1");
    await post().delete("p1", { baseVersion: 7 });
    expect(calls).toStrictEqual([
      "DELETE /content/post/p1",
      "DELETE /content/post/p1?base_version=7",
    ]);
  });

  it("uses the routes of the server", async () => {
    await post().versions("p1");
    await post().versions("p1", { page: 2, limit: 5 });
    await post().version("p1", 3);
    await post().compareVersions("p1", 3);
    await post().compareVersions("p1", 3, 4);
    await post().restore("p1", 3);
    await post().restore("p1", 3, {
      dryRun: true,
      fields: ["title", "body"],
      baseVersion: 7,
    });
    await post().deleteVersions("p1");

    expect(calls).toStrictEqual([
      "GET /content/post/p1/versions",
      "GET /content/post/p1/versions?page=2&limit=5",
      "GET /content/post/p1/versions/3",
      "GET /content/post/p1/versions/3?compare=current",
      "GET /content/post/p1/versions/3?compare=4",
      "POST /content/post/p1/versions/3/restore",
      "POST /content/post/p1/versions/3/restore?dry_run=true&fields=title%2Cbody&base_version=7",
      "DELETE /content/post/p1/versions",
    ]);
  });

  it("returns the version of a record from the header", async () => {
    answer = () =>
      Response.json(
        { data: { id: "p1" } },
        { headers: { "X-Content-Version": "0" } },
      );
    await expect(post().getWithVersion("p1")).resolves.toStrictEqual({
      record: { id: "p1" },
      version: 0,
    });

    answer = () => Response.json({ data: { id: "p1" } });
    await expect(post().getWithVersion("p1")).resolves.toStrictEqual({
      record: { id: "p1" },
    });
  });

  it("sends the base version only if there is one", async () => {
    await post().update("p1", { title: "a" });
    await post().update("p1", { title: "a" }, { baseVersion: 0 });
    expect(calls).toStrictEqual([
      "PUT /content/post/p1",
      "PUT /content/post/p1?base_version=0",
    ]);
  });

  it("tells the new version after an update", async () => {
    const onVersion = vi.fn();
    answer = () =>
      Response.json({ data: {} }, { headers: { "X-Content-Version": "8" } });
    await post().update("p1", {}, { onVersion });
    answer = () => Response.json({ data: {} });
    await post().update("p1", {}, { onVersion });
    expect(onVersion.mock.calls).toStrictEqual([[8], [undefined]]);
  });

  it("tells who has changed the record", async () => {
    const data = { version: 4, actor_id: "u1", actor_type: "user" };
    answer = () =>
      Response.json(
        { error: { code: "version_conflict", message: "changed", data } },
        { status: 409 },
      );
    const error: unknown = await post()
      .update("p1", {}, { baseVersion: 3 })
      .catch((e: unknown) => e);
    expect(error).toMatchObject({ status: 409 });
    expect(getVersionConflict(error)).toStrictEqual(data);
    expect(getVersionConflict(new FsRequestError("other", 409))).toBe(
      undefined,
    );
  });
});
