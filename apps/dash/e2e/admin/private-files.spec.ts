import { test, expect, type Page } from "@playwright/test";

import {
  createAdminApi,
  signedInContext,
  uniqueName,
  type AdminApi,
} from "../fixtures/api";

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

test.describe("Private files", () => {
  let admin: AdminApi;
  let page: Page;

  test.beforeAll(async () => {
    admin = await createAdminApi();
  });
  test.afterAll(() => admin.dispose());

  test.beforeEach(async ({ browser }) => {
    const disks = await admin.call<{
      private: string[];
      default_private: boolean;
    }>("GET", "/file/disks");
    test.skip(
      disks.private.length !== 1 || disks.default_private,
      "needs a server with a public default disk and one private disk",
    );
    page = await (await signedInContext(browser, "admin", "123")).newPage();
  });
  test.afterEach(() => page?.context().close());

  const uploadPrivate = async (name: string) => {
    await page.goto("/dash/files");
    await page.getByLabel("Upload as").click();
    await page.getByRole("option", { name: "Private" }).click();
    await page
      .locator('input[type="file"]')
      .setInputFiles({ name, mimeType: "image/png", buffer: PNG });
    await expect(
      page.getByText("Successfully uploaded 1 file(s)"),
    ).toBeVisible();
    await page.getByLabel("Search files").fill(name);
    return page.getByRole("main").getByRole("button", { name });
  };

  test("are marked, and open and download with a new link", async () => {
    const name = `${uniqueName("private")}.png`;
    const tile = await uploadPrivate(name);
    await expect(tile.getByText("Private file")).toBeAttached();
    // An upload of one file selects it.
    if ((await tile.getAttribute("aria-pressed")) !== "true") {
      await tile.click();
    }

    const popup = page.waitForEvent("popup");
    await page.getByRole("button", { name: "Open", exact: true }).click();
    const opened = await popup;
    await opened.waitForURL(/\/file\/content\/.*signature=/);
    await expect(opened.locator("img")).toHaveJSProperty("naturalWidth", 1);
    const plain = opened.url().split("?")[0];
    expect((await admin.api.get(plain)).status()).toBe(403);

    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download" }).click();
    expect((await download).suggestedFilename()).toBe(name);
  });

  test("show their preview after the link has expired", async () => {
    const name = `${uniqueName("expired")}.png`;
    await uploadPrivate(name);
    // The list has only links that do not work.
    await page.route("**/api/content/file?**", async (route) => {
      const response = await route.fetch();
      const body = (await response.text()).replaceAll("signature=", "$&x");
      await route.fulfill({ response, body });
    });
    await page.goto("/dash/files");
    await page.getByLabel("Search files").fill(name);
    const image = page
      .getByRole("main")
      .getByRole("button", { name })
      .locator("img");
    await expect(image).toHaveJSProperty("naturalWidth", 1);
    await expect(image).not.toHaveAttribute("src", /signature=x/);
  });

  test("cannot be inserted into a rich text", async () => {
    const name = `${uniqueName("text")}.png`;
    await uploadPrivate(name);
    await page.goto("/dash/content/product/create");
    await page.locator(".ProseMirror").click();
    await page.getByRole("button", { name: "Image", exact: true }).click();
    await page.getByRole("menuitem", { name: "Upload image" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Search files").fill(name);
    await dialog.getByRole("button", { name }).click();
    await expect(
      dialog.getByRole("button", { name: "Select 1 File" }),
    ).toBeDisabled();
    await expect(dialog.getByText("Upload as")).toHaveCount(0);
  });
});
