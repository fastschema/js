import { beforeEach, describe, expect, it, vi } from "vitest";

import { FsFileSchema } from "src/file";

import type { FastSchema } from "src/fs";

const post = vi.fn(async (_url: string, _init?: unknown) => ({ id: "f1" }));
const del = vi.fn(async (_url: string, _init?: unknown) => undefined);

const createFile = (authUser?: { id: string }) =>
  new FsFileSchema(
    {
      request: () => ({ post, delete: del }),
      state: () => ({ authUser }),
    } as unknown as FastSchema,
    { name: "file", namespace: "files", fields: [] } as never,
  );

const created = () =>
  (post.mock.calls[0]?.[1] as { data: Record<string, unknown> }).data;

beforeEach(() => {
  post.mockClear();
  del.mockClear();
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
