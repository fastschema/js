import { beforeEach, describe, expect, it, vi } from "vitest";

import { FsFileSchema } from "src/file";
import { isPrivateFileURL, toDownloadURL } from "src/types";

import type { FastSchema } from "src/fs";

const post = vi.fn(async (_url: string, _init?: unknown) => ({ id: "f1" }));
const get = vi.fn(async (_url: string) => ({}) as unknown);
const del = vi.fn(async (_url: string, _init?: unknown) => undefined);

const createFile = (authUser?: { id: string }) =>
  new FsFileSchema(
    {
      request: () => ({ get, post, delete: del }),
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
    const disks = { private: ["documents"], default_private: false };
    get.mockResolvedValue(disks);
    await expect(createFile().disks()).resolves.toEqual(disks);
    expect(get).toHaveBeenCalledWith("/file/disks");
  });

  it("asks for a new link", async () => {
    get.mockResolvedValue({ id: "f1", url: link });
    await expect(createFile().getURL("f1")).resolves.toBe(link);
    expect(get).toHaveBeenCalledWith("/content/file/f1?select=disk,path");
    get.mockResolvedValue({ id: "f1" });
    await expect(createFile().getURL("f1")).rejects.toThrow("no URL");
  });

  it.each([
    [link, true],
    ["/api/file/content/f1?signature=x&expires=1", true],
    ["http://localhost:8000/files/2026/01/a.png", false],
    ["http://localhost:8000/api/file/content/f1", false],
    ["https://example.com/file/content/a.png?x=1#&signature=1", false],
    ["https://example.com/a.png?X-Amz-Signature=1", false],
    ["", false],
    [undefined, false],
    [null, false],
  ])("isPrivateFileURL(%s) is %s", (url, want) => {
    expect(isPrivateFileURL(url)).toBe(want);
  });

  it("changes only a link to a private file for a download", () => {
    expect(toDownloadURL(link)).toBe(`${link}&download=1`);
    expect(toDownloadURL(`${link}&download=1`)).toBe(`${link}&download=1`);
    expect(toDownloadURL("https://example.com/a.png")).toBe(
      "https://example.com/a.png",
    );
  });
});
