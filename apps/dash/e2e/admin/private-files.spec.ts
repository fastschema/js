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
  let disk: string;

  test.beforeAll(async () => {
    admin = await createAdminApi();
  });
  test.afterAll(() => admin.dispose());

  test.beforeEach(async ({ browser }) => {
    const disks = await admin.call<{
      private: string[];
      default_private: boolean;
      default_allowed: boolean;
    }>("GET", "/file/disks");
    test.skip(
      disks.private.length !== 1 || disks.default_private,
      "needs a server with a public default disk and one private disk",
    );
    disk = disks.private[0];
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

  test("work for a role with a rule and without the detail", async ({
    browser,
  }) => {
    const name = uniqueName("lawyer");
    const role = await admin.createRole(name, [
      { resource: "api.config", value: "allow" },
      { resource: "api.content.file.list", value: "allow" },
      {
        resource: "api.file.upload",
        value: `$context.Arg("disk") == "${disk}"`,
      },
    ]);
    await admin.createUser(name, [role.id]);
    const context = await signedInContext(browser, name);
    const own = await context.newPage();
    await own.goto("/dash/files");
    await expect(own.getByLabel("Upload as")).toHaveText("Private");
    await own.locator('input[type="file"]').setInputFiles({
      name: `${name}.png`,
      mimeType: "image/png",
      buffer: PNG,
    });
    await expect(
      own.getByText("Successfully uploaded 1 file(s)"),
    ).toBeVisible();

    await own.getByLabel("Search files").fill(name);
    const tile = own.getByRole("main").getByRole("button", { name });
    await expect(tile.getByText("Private file")).toBeAttached();
    if ((await tile.getAttribute("aria-pressed")) !== "true") {
      await tile.click();
    }
    const popup = own.waitForEvent("popup");
    await own.getByRole("button", { name: "Open", exact: true }).click();
    await expect((await popup).locator("img")).toHaveJSProperty(
      "naturalWidth",
      1,
    );
    const download = own.waitForEvent("download");
    await own.getByRole("button", { name: "Download" }).click();
    expect((await download).suggestedFilename()).toBe(`${name}.png`);
    await context.close();

    // The server keeps a user who has files.
    const files = await admin.call<{ items: { id: string }[] }>(
      "GET",
      `/content/file?select=id&filter={"name":"${name}.png"}`,
    );
    await admin.call(
      "DELETE",
      "/file",
      files.items.map((file) => file.id),
    );
  });

  test("are not external files that look like one", async () => {
    const name = `${uniqueName("external")}.png`;
    const url = "https://example.com/file/content/x?signature=1";
    const { id } = await admin.call("GET", "/auth/me");
    await admin.call("POST", "/content/file", {
      owner_id: id,
      name,
      path: url,
      type: "image/png",
      size: 1,
      disk,
    });
    await page.route("https://example.com/**", (route) => route.abort());
    await page.goto("/dash/files");
    await page.getByLabel("Search files").fill(name);
    await page.getByRole("main").getByRole("button", { name }).click();
    await expect(
      page.getByRole("link", { name: "Open", exact: true }),
    ).toHaveAttribute("href", url);
    await expect(page.getByText("Private file")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Download" })).toHaveCount(0);
  });
});
