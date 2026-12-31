import { crc32, deflateSync } from "node:zlib";

import { expect, test, type Locator, type Page } from "@playwright/test";

import {
  createAdminApi,
  signedInContext,
  uniqueName,
  type AdminApi,
} from "../fixtures/api";

import type { AppConfig, FsFile } from "fastschema";

const chunk = (type: string, data: Buffer) => {
  const body = Buffer.concat([Buffer.from(type), data]);
  const size = Buffer.alloc(4);
  size.writeUInt32BE(data.length);
  const sum = Buffer.alloc(4);
  sum.writeUInt32BE(crc32(body));
  return Buffer.concat([size, body, sum]);
};

/** A black image that is larger than all thumbnails. */
const WIDTH = 3000;
const image = () => {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(WIDTH, 0);
  header.writeUInt32BE(2000, 4);
  header[8] = 8;
  return Buffer.concat([
    Buffer.from("\u0089PNG\r\n\u001A\n", "latin1"),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(Buffer.alloc((WIDTH + 1) * 2000))),
    chunk("IEND", Buffer.alloc(0)),
  ]);
};

const shownWidth = (img: Locator) =>
  img.evaluate((element: HTMLImageElement) => element.naturalWidth);

test.describe("Thumbnails", () => {
  let admin: AdminApi;
  let page: Page;

  test.beforeAll(async () => {
    admin = await createAdminApi();
  });
  test.afterAll(() => admin.dispose());

  test.beforeEach(async ({ browser }) => {
    const { thumbnails } = await admin.call<AppConfig>("GET", "/config");
    test.skip(!thumbnails, "needs a server that makes thumbnails");
    page = await (await signedInContext(browser, "admin", "123")).newPage();
  });
  test.afterEach(() => page?.context().close());

  const upload = async (disk = ""): Promise<FsFile> => {
    const name = `${uniqueName("photo")}.png`;
    const res = await admin.api.post(
      `${process.env.VITE_BASE_API_URL}/api/file/upload${disk && `?disk=${disk}`}`,
      {
        headers: admin.headers,
        multipart: { file: { name, mimeType: "image/png", buffer: image() } },
      },
    );
    return (await res.json()).data.success[0];
  };

  const openLibrary = async (file: FsFile) => {
    await page.goto("/dash/files");
    // The result of the search replaces the tile that the first list shows.
    const search = page.waitForResponse(
      (response) =>
        /\/api\/content\/file\?/.test(response.url()) &&
        response.url().includes(file.name),
    );
    await page.getByLabel("Search files").fill(file.name);
    await search;
    return page.getByRole("main").getByRole("button", { name: file.name });
  };

  const expectThumbnail = async (img: Locator) => {
    await expect(img).toHaveAttribute("src", /\/file\/thumbnail\//);
    await expect.poll(() => shownWidth(img)).toBeGreaterThan(1);
    expect(await shownWidth(img)).toBeLessThan(WIDTH);
  };

  test("are shown in the media library instead of the original", async () => {
    const file = await upload();
    const originals: string[] = [];
    page.on("request", (request) => {
      if (request.url() === file.url) originals.push(request.url());
    });

    const tile = await openLibrary(file);
    await expectThumbnail(tile.locator("img"));
    expect(originals).toEqual([]);
  });

  test("are shown for a private file", async () => {
    const { private: disks } = await admin.call<{ private: string[] }>(
      "GET",
      "/file/disks",
    );
    test.skip(disks.length === 0, "needs a private disk");
    const tile = await openLibrary(await upload(disks[0]));
    await expectThumbnail(tile.locator("img"));
  });

  test("get new links after they have expired", async () => {
    const { private: disks } = await admin.call<{ private: string[] }>(
      "GET",
      "/file/disks",
    );
    test.skip(disks.length === 0, "needs a private disk");
    const file = await upload(disks[0]);
    // As if the list was loaded some time ago.
    await page.route(/\/api\/content\/file\?/, async (route) => {
      const response = await route.fetch();
      const body = await response.text();
      await route.fulfill({
        response,
        body: body.replaceAll(/expires=\d+/g, "expires=1700000000"),
      });
    });
    const requests: string[] = [];
    page.on("request", (request) => {
      const { pathname, searchParams } = new URL(request.url());
      if (!pathname.includes(`${file.id}`)) return;
      const route = pathname
        .replace(/^\/api\//, "")
        .split("/", 2)
        .join("/");
      const isOld = searchParams.get("expires") === "1700000000";
      requests.push(isOld ? `old ${route}` : route);
    });

    const tile = await openLibrary(file);
    await expectThumbnail(tile.locator("img"));
    // The original is never requested. The tile can be made again by the search.
    expect([...new Set(requests)]).toEqual([
      "old file/thumbnail",
      "content/file",
      "file/thumbnail",
    ]);
    // Once for the tile of the first list and once for the one of the search.
    expect(
      requests.filter((route) => route === "content/file").length,
    ).toBeLessThanOrEqual(2);
  });

  test("are replaced by larger ones when their place grows", async () => {
    const file = await upload();
    const { thumbnails = {} } = await admin.call<AppConfig>("GET", "/config");
    const widths = Object.values(thumbnails).map(({ width }) => width ?? 0);
    test.skip(Math.max(...widths) < 1200, "needs a large size");
    const tile = await openLibrary(file);
    const img = tile.locator("img");
    await expectThumbnail(img);
    const before = await shownWidth(img);

    const resize = (style: string) =>
      img.evaluate((element, value) => {
        element.parentElement!.style.cssText = value;
      }, style);
    await resize("width: 700px; height: 700px");
    await expect.poll(() => shownWidth(img)).toBeGreaterThan(before);
    const after = await img.getAttribute("src");
    expect(after).toContain("/file/thumbnail/");
    await resize("width: 100px; height: 100px");
    await page.waitForTimeout(300);
    await expect(img).toHaveAttribute("src", after!);
  });

  test("wait until their place is visible", async () => {
    const file = await upload();
    await page.addInitScript(() => {
      document.addEventListener("DOMContentLoaded", () => {
        const style = document.createElement("style");
        style.id = "hide-tiles";
        style.textContent = "button span:has(> img) { display: none; }";
        document.head.append(style);
      });
    });
    const requested: string[] = [];
    page.on("request", (request) => {
      if (request.url().includes(`${file.id}`)) requested.push(request.url());
    });
    const img = (await openLibrary(file)).locator("img");
    await expect(img).toHaveCount(1);
    await page.waitForTimeout(300);
    expect(requested).toEqual([]);
    await page.evaluate(() => document.querySelector("#hide-tiles")!.remove());
    await expectThumbnail(img);
  });

  test("are replaced by the original if they do not load", async () => {
    const file = await upload();
    await page.route("**/file/thumbnail/**", (route) =>
      route.fulfill({ status: 503 }),
    );
    const img = (await openLibrary(file)).locator("img");
    await expect(img).toHaveAttribute("src", file.url!);
    await expect.poll(() => shownWidth(img)).toBe(WIDTH);
  });

  test("are shown in a file field and in the content list", async () => {
    const file = await upload();
    const schema = await admin.createSchema([
      { type: "string", name: "title" },
      {
        type: "file",
        name: "photo",
        relation: {
          schema: "file",
          field: uniqueName("used"),
          type: "o2m",
          owner: false,
        },
      },
    ]);
    const record = await admin.call("POST", `/content/${schema}`, {
      title: "One",
      photo: { id: file.id },
    });

    await page.goto(`/dash/content/${schema}`);
    await expectThumbnail(
      page.getByRole("row", { name: /One/ }).getByAltText(file.name),
    );

    await page.goto(`/dash/content/${schema}/edit?id=${record.id}`);
    await expectThumbnail(page.getByAltText(file.name));
    await admin.call("DELETE", `/content/${schema}/${record.id}`);
  });
});
