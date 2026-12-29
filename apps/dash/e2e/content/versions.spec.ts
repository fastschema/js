import { signedInContext, TEST_PASSWORD, uniqueName } from "../fixtures/api";
import { expect, test } from "../fixtures/api.fixture";

import type { AdminApi } from "../fixtures/api";
import type { Page } from "@playwright/test";

const fields = [
  { type: "string", name: "title", label: "Title" },
  { type: "string", name: "note", label: "Note" },
];

const createRecord = async (api: AdminApi) => {
  const schema = await api.createSchema(fields, { versions: {} });
  const { id } = await api.call("POST", `/content/${schema}`, {
    title: "One",
    note: "First",
  });
  return {
    id,
    path: `/content/${schema}/${id}`,
    url: `/dash/content/${schema}/edit?id=${id}`,
  };
};

const press = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: true }).click();
const saved = (page: Page) => page.getByText(/saved successfully/).first();

test.describe("Versions of content", () => {
  test("are turned on in the schema editor", async ({
    authenticatedPage: page,
    api,
  }) => {
    const schema = await api.createSchema(fields);
    await page.goto(`/dash/schemas/edit?schema=${schema}`);
    await page.getByRole("switch", { name: "Versions" }).click();
    await page.getByLabel("Versions to keep of a record").fill("5");
    const save = page.locator('button[type="submit"]', { hasText: "Save" });
    await save.click();
    await expect(save).toBeDisabled();
    expect(await api.call("GET", `/schema/${schema}`)).toMatchObject({
      versions: { keep: 5 },
    });

    const { id } = await api.call("POST", `/content/${schema}`, {
      title: "One",
    });
    await page.goto(`/dash/content/${schema}/edit?id=${id}`);
    await press(page, "History");
    await expect(page.getByRole("list", { name: "Versions" })).toContainText(
      "Created",
    );
  });

  test("can be compared and restored field by field", async ({
    authenticatedPage: page,
    api,
  }) => {
    const { path, url } = await createRecord(api);
    await page.goto(url);
    await page.locator("#title").fill("Two");
    await page.locator("#note").fill("Second");
    await press(page, "Update");
    await expect(saved(page)).toBeVisible();

    await press(page, "History");
    const sheet = page.getByRole("dialog");
    const versions = sheet.getByRole("list", { name: "Versions" });
    await expect(versions.getByRole("listitem")).toHaveCount(2);
    await expect(versions).toContainText("admin");
    await versions.getByRole("button").first().click();
    const changes = sheet.getByRole("list", { name: "Changes" });
    await expect(changes).toContainText("One");
    await expect(changes).toContainText("Two");

    await press(page, "All versions");
    await versions.getByRole("button").last().click();
    await press(page, "Restore...");
    await sheet.getByRole("checkbox", { name: "Note" }).click();
    // Until now, nothing is changed.
    expect(await api.call("GET", path)).toMatchObject({ title: "Two" });
    await press(page, "Restore these fields");
    await expect(sheet).toBeHidden();
    await expect(page.locator("#title")).toHaveValue("One");
    await expect(page.locator("#note")).toHaveValue("Second");
    expect(await api.call("GET", path)).toMatchObject({
      title: "One",
      note: "Second",
    });

    await press(page, "History");
    await expect(versions).toContainText("Restored from version 1");
  });

  test("two editors do not overwrite each other without a question", async ({
    authenticatedPage: page,
    api,
  }) => {
    const { path, url } = await createRecord(api);
    await page.goto(url);
    await page.locator("#title").fill("Mine");
    await api.call("PUT", path, { title: "Theirs", note: "Theirs too" });

    await press(page, "Update");
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText("admin saved it");
    await press(page, "View their changes");
    await expect(dialog.getByRole("list", { name: "Changes" })).toContainText(
      "Theirs too",
    );
    expect(await api.call("GET", path)).toMatchObject({ title: "Theirs" });

    await press(page, "Overwrite");
    await expect(saved(page)).toBeVisible();
    expect(await api.call("GET", path)).toMatchObject({
      title: "Mine",
      note: "Theirs too",
    });

    // The page knows the version of its own save.
    await expect(page.locator("#note")).toHaveValue("Theirs too");
    await page.locator("#title").fill("Mine again");
    await press(page, "Update");
    await expect
      .poll(() => api.call("GET", path))
      .toMatchObject({ title: "Mine again" });
    await expect(dialog).toBeHidden();
  });

  test("an editor can take the record of the other one", async ({
    authenticatedPage: page,
    api,
  }) => {
    const { path, url } = await createRecord(api);
    await page.goto(url);
    await page.locator("#title").fill("Mine");
    await api.call("PUT", path, { title: "Theirs" });
    await press(page, "Update");
    await press(page, "Discard mine");
    await expect(page.locator("#title")).toHaveValue("Theirs");
    await page.locator("#title").fill("Based on theirs");
    await press(page, "Update");
    await expect(saved(page)).toBeVisible();
    expect(await api.call("GET", path)).toMatchObject({
      title: "Based on theirs",
    });
  });

  test("a role without the permission sees why there is no history", async ({
    browser,
    api,
  }) => {
    const { url } = await createRecord(api);
    const schema = url.split("/")[3];
    const name = uniqueName("reader");
    const role = await api.createRole(name, [
      { resource: "api.config", value: "allow" },
      { resource: `api.content.${schema}.detail`, value: "allow" },
      { resource: `api.content.${schema}.list`, value: "allow" },
      { resource: `api.content.${schema}.update`, value: "allow" },
    ]);
    await api.createUser(name, [role.id]);
    const context = await signedInContext(browser, name, TEST_PASSWORD);
    const page = await context.newPage();
    await page.goto(url);
    await press(page, "History");
    await expect(page.getByRole("alert")).toContainText("roles do not allow");
    await context.close();
  });
});
