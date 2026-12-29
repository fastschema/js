import { beforeEach, describe, expect, it, vi } from "vitest";

import { FsFileSchema } from "src/file";
import { FsRequestError } from "src/request";
import { isPrivateFile } from "src/types";

import type { FastSchema } from "src/fs";

const post = vi.fn(async (_url: string, _init?: unknown) => ({ id: "f1" }));
const get = vi.fn(async (_url: string) => ({}) as unknown);
const del = vi.fn(async (_url: string, _init?: unknown) => undefined);

const createFile = (
  authUser?: { id: string },
  baseApiUrl = "http://localhost:8000/api",
) =>
  new FsFileSchema(
    {
      request: () => ({
        get,
        post,
        delete: del,
        baseApiUrl: () => baseApiUrl,
      }),
      state: () => ({ authUser }),
    } as unknown as FastSchema,
    { name: "file", namespace: "files", fields: [] } as never,
  );

const created = () =>
  (post.mock.calls[0]?.[1] as { data: Record<string, unknown> }).data;

beforeEach(() => {
  post.mockClear();
  del.mockClear();
  get.mockReset();
});

describe("FsFileSchema.deleteFiles", () => {
  it("deletes the records and their content with one request", async () => {
    await createFile().deleteFiles(["a", "b"]);
    expect(del).toHaveBeenCalledTimes(1);
    expect(del).toHaveBeenCalledWith("/file", { data: ["a", "b"] });
  });
});

describe("FsFileSchema.registerURL", () => {
  it("sends the signed-in user as the owner", async () => {
    await createFile({ id: "u1" }).registerURL({
      url: "https://example.com/a/My%20pic.PNG?size=2",
    });
    expect(created()).toMatchObject({
      path: "https://example.com/a/My%20pic.PNG?size=2",
      name: "My pic.PNG",
      type: "image/png",
      owner_id: "u1",
    });
  });

  it("keeps the given name and type", async () => {
    await createFile({ id: "u1" }).registerURL({
      url: "http://example.com/",
      name: "logo",
      type: "image/webp",
    });
    expect(created()).toMatchObject({ name: "logo", type: "image/webp" });
  });

  it.each(["javascript:alert(1)", "data:text/html,x", "/local.png", "example"])(
    "refuses %s",
    async (url) => {
      await expect(createFile().registerURL({ url })).rejects.toThrow(
        /http:\/\/ or https:\/\//,
      );
      expect(post).not.toHaveBeenCalled();
    },
  );
});

describe("private files", () => {
  const link =
    "http://localhost:8000/api/file/content/f1?expires=1800000000&signature=a-b_c";

  it("names the disk only if it is given", async () => {
    const file = new File(["a"], "a.txt");
    await createFile().upload([file]);
    await createFile().upload([file], { disk: "" });
    await createFile().upload([file], { disk: "my docs&more" });
    expect(post.mock.calls.map(([url]) => url)).toEqual([
      "/file/upload",
      "/file/upload",
      "/file/upload?disk=my+docs%26more",
    ]);
  });

  it("returns the disks of the server", async () => {
    const disks = {
      private: ["documents"],
      default_private: false,
      default_allowed: false,
    };
    get.mockResolvedValue(disks);
    await expect(createFile().disks()).resolves.toEqual(disks);
    expect(get).toHaveBeenCalledWith("/file/disks");
  });

  const record = { id: "f1", disk: "documents", path: "a.txt", url: link };

  it("asks for a new link", async () => {
    get.mockResolvedValue(record);
    await expect(createFile().getURL("f1")).resolves.toBe(link);
    expect(get).toHaveBeenCalledTimes(1);
    expect(get).toHaveBeenCalledWith("/content/file/f1?select=disk,path");
    get.mockResolvedValue({ id: "f1" });
    await expect(createFile().getURL("f1")).rejects.toThrow("no URL");
  });

  it("asks for new links with the thumbnails", async () => {
    const thumbnails = { small: `${link}&small` };
    get.mockResolvedValue({ ...record, thumbnails });
    await expect(createFile().getLinks("f1")).resolves.toEqual({
      url: link,
      thumbnails,
    });
    expect(get).toHaveBeenCalledWith("/content/file/f1?select=disk,path,type");
  });

  it("changes only the link to a private file for a download", async () => {
    get.mockResolvedValue(record);
    await expect(createFile().getURL("f1", { download: true })).resolves.toBe(
      `${link}&download=1`,
    );
    const url = "https://example.com/a.png?signature=1";
    get.mockResolvedValue({ id: "f1", disk: "", path: url, url });
    await expect(createFile().getURL("f1", { download: true })).resolves.toBe(
      url,
    );
  });

  it("finds the link in the list if the user may only list files", async () => {
    const forbidden = new FsRequestError("Forbidden", 403);
    get.mockRejectedValueOnce(forbidden).mockResolvedValueOnce({
      items: [{ ...record, id: "f0", url: "other" }, record],
    });
    await expect(createFile().getURL("f1")).resolves.toBe(link);
    const query = new URLSearchParams(get.mock.calls[1][0].split("?")[1]);
    expect(get.mock.calls[1][0]).toMatch(/^\/content\/file\?/);
    expect(query.get("select")).toBe("disk,path");
    expect(JSON.parse(query.get("filter") ?? "")).toEqual({ id: "f1" });

    // The rule of a role can replace the filter.
    get.mockRejectedValueOnce(forbidden).mockResolvedValueOnce({
      items: [{ ...record, id: "f0" }],
    });
    await expect(createFile().getURL("f1")).rejects.toBe(forbidden);
    get.mockRejectedValueOnce(forbidden).mockRejectedValueOnce(new Error("x"));
    await expect(createFile().getURL("f1")).rejects.toBe(forbidden);
  });

  it("does not read the list after another error", async () => {
    const missing = new FsRequestError("Not found", 404);
    get.mockRejectedValue(missing);
    await expect(createFile().getURL("f1")).rejects.toBe(missing);
    expect(get).toHaveBeenCalledTimes(1);
  });

  const external = "https://example.com/api/file/content/f1?signature=1";
  it.each([
    ["a link of the server", record, true],
    ["a relative link", { ...record, url: link.slice(21) }, true],
    ["a public file", { ...record, url: "http://localhost/a.txt" }, false],
    ["an external file", { ...record, path: external, url: external }, false],
    ["the link of another file", { ...record, id: "f2" }, false],
    ["a record without a path", { ...record, path: undefined }, false],
    ["a record without a URL", { ...record, url: undefined }, false],
  ])("isPrivateFile for %s", (_, file, want) => {
    expect(isPrivateFile(file as never)).toBe(want);
  });

  it.each([
    [link, true],
    ["/api/file/content/f1?signature=x&expires=1", true],
    ["HTTP://LOCALHOST:8000/api/file/content/f1?expires=1&signature=x", true],
    ["http://localhost:8000/files/2026/01/a.png", false],
    ["http://localhost:8000/api/file/content/f1", false],
    ["http://localhost:8000/other/api/file/content/f1?signature=1", false],
    [external, false],
    [
      "http://localhost:8000@example.com/api/file/content/f1?signature=1",
      false,
    ],
    ["https://example.com/a.png?X-Amz-Signature=1", false],
    ["http://", false],
    ["", false],
    [undefined, false],
    [null, false],
  ])("isPrivateURL(%s) is %s", (url, want) => {
    expect(createFile().isPrivateURL(url)).toBe(want);
  });

  it("compares with the page if the API has no address of its own", () => {
    vi.stubGlobal("location", { href: "http://localhost:8000/dash/files" });
    expect(createFile(undefined, "/api").isPrivateURL(link)).toBe(true);
    expect(createFile(undefined, "/api").isPrivateURL(external)).toBe(false);
    vi.unstubAllGlobals();
    expect(createFile(undefined, "/api").isPrivateURL(link)).toBe(false);
  });
});
