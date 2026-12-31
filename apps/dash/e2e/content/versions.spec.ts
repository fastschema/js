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

    await page.goto(`/dash/schemas/edit?schema=${schema}`);
    await page.getByRole("switch", { name: "Versions" }).click();
    await expect(page.getByText(/history of the records ends/)).toBeVisible();
    await save.click();
    await expect(save).toBeDisabled();
    expect(await api.call("GET", `/schema/${schema}`)).not.toHaveProperty(
      "versions",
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

  test("relations and files that are saved at once are no conflict", async ({
    authenticatedPage: page,
    api,
  }) => {
    const target = await api.createSchema([{ type: "string", name: "name" }]);
    await api.call("POST", `/content/${target}`, { name: "first" });
    const schema = await api.createSchema(
      [
        ...fields,
        {
          type: "relation",
          name: "tags",
          relation: {
            type: "m2m",
            schema: target,
            field: "owners",
            owner: false,
            optional: true,
          },
        },
        { type: "file", name: "images", multiple: true },
      ],
      { versions: {} },
    );
    const { id } = await api.call("POST", `/content/${schema}`, {
      title: "One",
    });
    const path = `/content/${schema}/${id}`;
    const image = uniqueName("versions");
    await api.uploadPixel(`${image}.png`);
    const attach = () =>
      page
        .getByRole("dialog")
        .getByRole("button", { name: /^Attach/ })
        .click();

    await page.goto(`/dash/content/${schema}/edit?id=${id}`);
    await page.locator("#title").fill("Mine");
    await press(page, "Manage tags");
    const row = page.getByRole("dialog").locator('[data-slot="table-row"]');
    await row.filter({ hasText: "first" }).getByRole("checkbox").click();
    await attach();
    await expect(page.getByText("1 record attached")).toBeVisible();
    await page.keyboard.press("Escape");
    await press(page, "Select Files");
    await page.getByRole("tab", { name: "Available" }).click();
    await page.getByLabel("Search files").fill(image);
    await page.getByRole("dialog").getByRole("button", { name: image }).click();
    await attach();
    await expect(page.getByText(/attached 1 file/)).toBeVisible();

    await press(page, "Update");
    await expect(saved(page)).toBeVisible();
    await expect(page.getByRole("dialog")).toBeHidden();
    expect(await api.call("GET", path)).toMatchObject({ title: "Mine" });

    // The change of someone else is one, and the unsaved title stays.
    await page.locator("#title").fill("Mine again");
    await api.call("PUT", path, { note: "Theirs" });
    await press(page, "Detach first");
    await expect(page.getByRole("dialog")).toContainText("Someone else");
    await press(page, "Keep editing");
    await expect(page.getByText(/Failed to detach/)).toBeVisible();
    await press(page, "Detach first");
    await press(page, "Overwrite");
    await expect(page.getByText("1 record detached")).toBeVisible();
    // The page loads the record again, and only then the next change is one it does not know.
    const loaded = page.waitForResponse(
      async (response) =>
        response.request().method() === "GET" &&
        response.url().includes(path) &&
        (await response.text()).includes("Mine again"),
    );
    await press(page, "Update");
    await loaded;
    expect(await api.call("GET", path)).toMatchObject({
      title: "Mine again",
      note: "Theirs",
    });

    await api.call("PUT", path, { note: "Theirs again" });
    await press(page, "Delete");
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Delete" })
      .click();
    await expect(page.getByText(/Load the page again/)).toBeVisible();
    expect(await api.call("GET", path)).toMatchObject({ note: "Theirs again" });

    const files = await api.call<{ items: { id: string }[] }>(
      "GET",
      `/content/file?select=id&filter={"name":"${image}.png"}`,
    );
    await api.call(
      "DELETE",
      "/file",
      files.items.map((file) => file.id),
    );
  });

  test("a record from before versions takes requests at once", async ({
    authenticatedPage: page,
    api,
  }) => {
    const target = await api.createSchema([{ type: "string", name: "name" }]);
    const names = ["first", "second"];
    const tags: { id: string }[] = [];
    for (const name of names) {
      tags.push(await api.call("POST", `/content/${target}`, { name }));
    }
    const schema = await api.createSchema([
      ...fields,
      {
        type: "relation",
        name: "labels",
        relation: {
          type: "m2m",
          schema: target,
          field: "entries",
          owner: false,
          optional: true,
        },
      },
    ]);
    const { id } = await api.call("POST", `/content/${schema}`, {
      title: "One",
      labels: tags.map((tag) => ({ id: tag.id })),
    });
    const path = `/content/${schema}/${id}`;
    await page.goto(`/dash/schemas/edit?schema=${schema}`);
    await page.getByRole("switch", { name: "Versions" }).click();
    await page.locator('button[type="submit"]', { hasText: "Save" }).click();
    await expect
      .poll(() => api.call("GET", `/schema/${schema}`))
      .toHaveProperty("versions");

    // The first request is late, so the others have to wait for it.
    let isFirst = true;
    await page.route(`**/api${path}*`, async (route) => {
      if (route.request().method() === "PUT" && isFirst) {
        isFirst = false;
        await new Promise((resolve) => setTimeout(resolve, 1500));
      }
      await route.continue();
    });
    await page.goto(`/dash/content/${schema}/edit?id=${id}`);
    await page.locator("#title").fill("Mine");
    for (const name of names) {
      await press(page, `Detach ${name}`);
      await expect(
        page.getByRole("button", { name: `Detach ${name}` }),
      ).toHaveAttribute("aria-busy", "true");
    }
    await press(page, "Update");
    await expect(saved(page)).toBeVisible();
    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(
      page.getByRole("button", { name: /^Detach (first|second)/ }),
    ).toHaveCount(0);
    expect(await api.call("GET", path)).toMatchObject({ title: "Mine" });

    await press(page, "Delete");
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Delete" })
      .click();
    await expect(page.getByText(/^Deleted/)).toBeVisible();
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
