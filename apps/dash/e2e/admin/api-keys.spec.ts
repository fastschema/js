import { test, expect, request, type Page } from "@playwright/test";

import {
  apiBase,
  createAdminApi,
  signedInContext,
  uniqueName,
  type AdminApi,
} from "../fixtures/api";

interface Created {
  id: string;
  key: string;
}

/** The status of the answer to a program that uses the key. */
const useKey = async (key: string, method: string, path: string) => {
  const api = await request.newContext();
  const response = await api.fetch(`${apiBase}/api${path}`, {
    method,
    headers: { Authorization: `Bearer ${key}` },
    data: method === "POST" ? { name: uniqueName("bykey") } : undefined,
  });
  const body = await response.json();
  await api.dispose();
  return { status: response.status(), id: body.data?.id as string };
};

const rowOf = (page: Page, name: string) =>
  page
    .locator('[data-slot="table-body"] [data-slot="table-row"]')
    .filter({ hasText: name });

test.describe("API keys", () => {
  let admin: AdminApi;
  let roleName: string;
  let roleId: string;

  test.beforeAll(async () => {
    admin = await createAdminApi();
    roleName = uniqueName("importer");
    const role = await admin.createRole(roleName, [
      { resource: "api.content.category.list", value: "allow" },
      { resource: "api.content.category.create", value: "allow" },
    ]);
    roleId = role.id;
  });
  test.afterAll(() => admin.dispose());

  test("a key is created, used, seen in the activity log and revoked", async ({
    browser,
  }) => {
    const name = uniqueName("key");
    const context = await signedInContext(browser, "admin", "123");
    const page = await context.newPage();
    await page.goto("/dash/");
    await page.getByRole("link", { name: "API Keys" }).click();
    await page.getByRole("button", { name: "Create", exact: true }).click();

    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Name").fill(name);
    await expect(
      dialog.getByRole("checkbox", { name: "Admin", exact: true }),
    ).toHaveCount(0);
    await dialog.getByRole("checkbox", { name: roleName }).check();
    await dialog.getByLabel("Expires").click();
    await page.getByRole("option", { name: "In 30 days" }).click();
    await dialog.getByRole("button", { name: "Create key" }).click();

    await expect(
      dialog.getByText("You cannot see this key again"),
    ).toBeVisible();
    const key = await dialog.getByLabel("API key").inputValue();
    expect(key).toMatch(/^fsk_[a-z2-7]{12}_[\w-]{43}$/);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "I have stored the key" }).click();
    await expect(dialog).toHaveCount(0);

    const row = rowOf(page, name);
    await expect(row).toContainText("active");
    await expect(row).toContainText(roleName);
    await expect(row).toContainText("admin");
    await expect(row).toContainText("never");
    expect(await page.content()).not.toContain(key);

    expect((await useKey(key, "GET", "/content/category")).status).toBe(200);
    expect((await useKey(key, "GET", "/content/post")).status).toBe(403);
    const created = await useKey(key, "POST", "/content/category");
    expect(created.status).toBe(200);
    await admin.call("DELETE", `/content/category/${created.id}`);

    await row.getByRole("button", { name: `Open menu of ${name}` }).click();
    await page.getByRole("menuitem", { name: "Show activity" }).click();
    await expect(page.getByLabel("Done by")).toHaveText("API key");
    const change = page.locator('[data-slot="table-body"]').getByRole("row");
    await expect(change).toHaveCount(1);
    await expect(change).toContainText(`API key ${name}`);
    await expect(change).toContainText("category");

    await page.goto("/dash/api-keys");
    await row.getByRole("button", { name: `Open menu of ${name}` }).click();
    await page.getByRole("menuitem", { name: "Revoke" }).click();
    const question = page.getByRole("alertdialog");
    await question.getByRole("button", { name: "Cancel" }).click();
    expect((await useKey(key, "GET", "/content/category")).status).toBe(200);

    await row.getByRole("button", { name: `Open menu of ${name}` }).click();
    await page.getByRole("menuitem", { name: "Revoke" }).click();
    await question.getByRole("button", { name: "Revoke" }).click();
    await expect(row).toContainText("revoked");
    expect((await useKey(key, "GET", "/content/category")).status).toBe(401);
    await context.close();
  });

  test("an expired key is marked and refused", async ({ browser }) => {
    const name = uniqueName("shortkey");
    const { id, key } = await admin.call<Created>("POST", "/api-key", {
      name,
      role_ids: [roleId],
      expires_at: new Date(Date.now() + 3000).toISOString(),
    });
    await expect
      .poll(async () => (await useKey(key, "GET", "/content/category")).status)
      .toBe(401);

    const context = await signedInContext(browser, "admin", "123");
    const page = await context.newPage();
    await page.goto("/dash/api-keys");
    await expect(rowOf(page, name)).toContainText("expired");
    await context.close();
    await admin.call("DELETE", `/api-key/${id}`);
  });

  test("a user without a root role has no access", async ({ browser }) => {
    const username = uniqueName("nokeys");
    const role = await admin.createRole(username, [
      { resource: "api.config", value: "allow" },
      { resource: "api.api-key.*", value: "allow" },
    ]);
    await admin.createUser(username, [role.id]);

    const context = await signedInContext(browser, username);
    const page = await context.newPage();
    await page.goto("/dash/api-keys");
    await expect(page.getByText("You do not have access")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Create", exact: true }),
    ).toHaveCount(0);
    const menu = page.getByRole("navigation", { name: "Main" });
    await expect(menu.getByRole("link", { name: "Users" })).toBeVisible();
    await expect(menu.getByRole("link", { name: "API Keys" })).toHaveCount(0);
    await context.close();
  });
});
