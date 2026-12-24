import { expect, test } from "../fixtures/api.fixture";

import type { Page } from "@playwright/test";

const openRecord = async (page: Page, schema: string, id: string) => {
  await page.goto(`/dash/content/${schema}/edit?id=${id}`);
  await expect(page.locator("#title")).toBeVisible();
};

const update = async (page: Page) => {
  await page.getByRole("button", { name: "Update" }).click();
  await expect(page.getByText(/saved successfully/).first()).toBeVisible();
};

test.describe("Values of a record", () => {
  test("saving the title leaves every other value as it was", async ({
    authenticatedPage: page,
    api,
  }) => {
    const schema = await api.createSchema([
      { type: "string", name: "title" },
      { type: "int", name: "views" },
      { type: "int", name: "count", default: 5 },
      { type: "bool", name: "flag", default: true },
      { type: "string", name: "note" },
      { type: "text", name: "body" },
      { type: "text", name: "rich" },
      { type: "json", name: "meta" },
    ]);
    const values = {
      views: 0,
      count: 0,
      flag: false,
      note: "",
      body: "line one\nline two <3 & more",
      rich: "<h2>Heading</h2><ul><li>One</li></ul>",
      meta: { zero: 0, list: [1, 2] },
    };
    const { id } = await api.call("POST", `/content/${schema}`, {
      title: "One",
      ...values,
    });

    await openRecord(page, schema, id);
    const updateButton = page.getByRole("button", { name: "Update" });
    await expect(page.locator(".ProseMirror").first()).toBeVisible();
    await expect(updateButton).toBeDisabled();
    await page.locator(".ProseMirror").last().click();
    await expect(updateButton).toBeDisabled();

    await page.locator("#title").fill("Two");
    await update(page);

    const saved = await api.call("GET", `/content/${schema}/${id}`);
    expect(saved).toMatchObject({ title: "Two", ...values });
  });

  test("an untouched record can be left without a question", async ({
    authenticatedPage: page,
    api,
  }) => {
    const schema = await api.createSchema([
      { type: "string", name: "title" },
      { type: "text", name: "body" },
    ]);
    await api.call("POST", `/content/${schema}`, {
      title: "One",
      body: "Text",
    });
    const dialogs: string[] = [];
    page.on("dialog", (dialog) => {
      dialogs.push(dialog.message());
      void dialog.accept();
    });

    await page.goto(`/dash/content/${schema}`);
    await page.getByRole("link", { name: "One" }).click();
    await expect(page.locator(".ProseMirror")).toContainText("Text");
    await page.goBack();
    await expect(page).toHaveURL(new RegExp(`/content/${schema}$`));
    expect(dialogs).toEqual([]);
  });

  test("a saved record keeps its values on screen and when it is opened again", async ({
    authenticatedPage: page,
    api,
  }) => {
    const schema = await api.createSchema([
      { type: "string", name: "title" },
      { type: "int", name: "views" },
      { type: "string", name: "note" },
    ]);
    const { id } = await api.call("POST", `/content/${schema}`, {
      title: "One",
      views: 1,
      note: "a",
    });

    await page.goto(`/dash/content/${schema}`);
    await page.getByRole("link", { name: "One" }).click();
    await page.locator("#title").fill("Two");
    await update(page);
    await expect(page.locator("#title")).toHaveValue("Two");

    // Another client changes the record while this one is on the list.
    await page.locator(`a[href$="/content/${schema}"]`).first().click();
    await expect(page.getByRole("link", { name: "Two" })).toBeVisible();
    await api.call("PUT", `/content/${schema}/${id}`, { note: "b" });

    await page.getByRole("link", { name: "Two" }).click();
    await expect(page.locator("#title")).toHaveValue("Two");
    await expect(page.locator("#note")).toHaveValue("b");
    await page.locator("#views").fill("2");
    await update(page);

    const saved = await api.call("GET", `/content/${schema}/${id}`);
    expect(saved).toMatchObject({ title: "Two", views: 2, note: "b" });
  });

  test("a number that is too large to show does not block the record and stays as it was", async ({
    authenticatedPage: page,
    api,
  }) => {
    const schema = await api.createSchema([
      { type: "string", name: "title" },
      { type: "int64", name: "big" },
      { type: "json", name: "meta" },
    ]);
    const { id } = await api.call(
      "POST",
      `/content/${schema}`,
      '{"title": "One", "big": 9007199254740993, "meta": {"n": 9007199254740993}}',
    );
    const path = `/content/${schema}/${id}`;
    const numbers = async () =>
      (await api.text(path)).match(/900719925474\d+/g) ?? [];
    const before = await numbers();
    expect(before).toHaveLength(2);
    expect(before[0]).toBe("9007199254740993");

    await openRecord(page, schema, id);
    await expect(page.locator("#big")).not.toBeEditable();
    await expect(page.locator("#meta")).not.toBeEditable();
    await page.locator("#title").fill("Two");
    await update(page);

    expect(await numbers()).toEqual(before);
    expect(await api.text(path)).toContain('"title":"Two"');
  });

  test("Back after a delete does not open the deleted record", async ({
    authenticatedPage: page,
    api,
  }) => {
    const schema = await api.createSchema([{ type: "string", name: "title" }]);
    await api.call("POST", `/content/${schema}`, { title: "One" });

    await page.goto(`/dash/content/${schema}`);
    await page.getByRole("link", { name: "One" }).click();
    await expect(page.locator("#title")).toBeVisible();
    await page.getByRole("button", { name: "Delete" }).click();
    await page
      .getByRole("alertdialog")
      .or(page.getByRole("dialog"))
      .getByRole("button", { name: "Delete" })
      .click();
    await expect(page).toHaveURL(new RegExp(`/content/${schema}$`));
    await page.goBack();
    await expect(page).toHaveURL(new RegExp(`/content/${schema}$`));
    await expect(page.locator("#title")).toBeHidden();
  });

  test("a record that does not exist is reported inside the dashboard", async ({
    authenticatedPage: page,
    api,
  }) => {
    const schema = await api.createSchema([{ type: "string", name: "title" }]);
    await page.goto(
      `/dash/content/${schema}/edit?id=019b0000-0000-7000-8000-000000000000`,
    );
    await expect(page.getByText("This record does not exist")).toBeVisible();
    await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
    await page.getByRole("link", { name: /^Back to/ }).click();
    await expect(page).toHaveURL(new RegExp(`/content/${schema}$`));
  });
});
