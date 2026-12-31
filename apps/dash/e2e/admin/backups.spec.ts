import { readFile } from "node:fs/promises";

import { test, expect, request, type Page } from "@playwright/test";

import {
  apiBase,
  createAdminApi,
  signedInContext,
  uniqueName,
  type AdminApi,
} from "../fixtures/api";

// The server needs BACKUP_ENABLED=true. It makes only one backup at a time.
test.describe.configure({ mode: "serial" });

const PASSPHRASE = "a passphrase of a test";

const rowsOf = (page: Page) =>
  page.locator('[data-slot="table-body"] [data-slot="table-row"]');

test.describe("backups", () => {
  let admin: AdminApi;

  test.beforeEach(async () => {
    admin = await createAdminApi();
    const { items } = await admin.call<{ items: { id: string }[] }>(
      "GET",
      "/backup",
    );
    for (const { id } of items) await admin.call("DELETE", `/backup/${id}`);
  });
  test.afterEach(() => admin.dispose());

  test("a backup is made, downloaded and deleted", async ({ browser }) => {
    const context = await signedInContext(browser, "admin", "123");
    const page = await context.newPage();
    await page.goto("/dash/");
    await page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name: "Backups" })
      .click();
    await expect(page.getByText("There are no backups yet.")).toBeVisible();
    await page.getByRole("button", { name: "Create", exact: true }).click();

    const dialog = page.getByRole("dialog");
    await expect(
      dialog.getByText("The content of uploaded files is not in the backup."),
    ).toBeVisible();
    await dialog
      .getByRole("textbox", { name: "Passphrase", exact: true })
      .fill(PASSPHRASE);
    await dialog.getByRole("button", { name: "Start backup" }).click();
    await expect(
      dialog.getByText("The passphrases are not the same"),
    ).toBeVisible();
    await dialog.getByLabel("Repeat passphrase").fill(PASSPHRASE);
    await dialog.getByRole("button", { name: "Start backup" }).click();
    await expect(dialog).toHaveCount(0);

    const row = rowsOf(page);
    await expect(row).toHaveCount(1);
    await expect(row.getByText("success")).toBeVisible({ timeout: 30_000 });
    await expect(row).toContainText("the content of uploaded files");
    await expect(row).toContainText("the rows of");

    const [download] = await Promise.all([
      page.waitForEvent("download"),
      row.getByRole("button", { name: /^Download backup-/ }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(
      /^backup-\d{8}-\d{6}-[\da-f]{12}\.tar\.gz\.age$/,
    );
    const file = await readFile(await download.path());
    expect(file.subarray(0, 21).toString()).toBe("age-encryption.org/v1");
    await expect(page).toHaveURL(/\/backups$/);

    await row.getByRole("button", { name: /^Delete backup-/ }).click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Delete" })
      .click();
    await expect(page.getByText("There are no backups yet.")).toBeVisible();
    await context.close();
  });

  test("a user without a root role has no access", async ({ browser }) => {
    const username = uniqueName("nobackups");
    const role = await admin.createRole(username, [
      { resource: "api.config", value: "allow" },
      { resource: "api.backup.*", value: "allow" },
    ]);
    await admin.createUser(username, [role.id]);
    const { id } = await admin.call("POST", "/backup", {
      passphrase: PASSPHRASE,
    });

    const context = await signedInContext(browser, username);
    const page = await context.newPage();
    await page.goto("/dash/backups");
    await expect(page.getByText("You do not have access")).toBeVisible();
    const menu = page.getByRole("navigation", { name: "Main" });
    await expect(menu.getByRole("link", { name: "Users" })).toBeVisible();
    await expect(menu.getByRole("link", { name: "Backups" })).toHaveCount(0);

    const path = `${apiBase}/api/backup/${id}/download`;
    expect((await context.request.get(path)).status()).toBe(403);
    const guest = await request.newContext({
      storageState: { cookies: [], origins: [] },
    });
    expect((await guest.get(path)).status()).toBe(401);
    await guest.dispose();
    await context.close();
  });
});
