import { expect, test } from "../fixtures/api.fixture";

import type { Page } from "@playwright/test";

const errorOf = (page: Page, name: string) => page.locator(`#${name}-error`);
const save = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).click();

test.describe("Validation rules", () => {
  test("a rule set in the schema editor applies to new content", async ({
    authenticatedPage: page,
    api,
  }) => {
    const schema = await api.createSchema([
      { type: "string", name: "title", label: "Title", optional: false },
    ]);
    await page.goto(`/dash/schemas/edit?schema=${schema}`);
    await page.getByRole("button", { name: "Settings of field Title" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Validation" }).click();
    await dialog.getByLabel("Minimum length").fill("9");
    await dialog.getByLabel("Maximum length").fill("5");
    await dialog.getByRole("button", { name: "Save" }).click();
    await expect(
      dialog.getByText(/Maximum length must not be less/),
    ).toBeVisible();

    await dialog.getByLabel("Minimum length").fill("3");
    await dialog.getByLabel("Pattern", { exact: true }).fill("^[a-z]+$");
    await dialog
      .getByLabel("Message for the pattern")
      .fill("Use small letters only");
    await dialog.getByRole("button", { name: "Save" }).click();
    await expect(dialog).toBeHidden();
    const saveSchema = page.locator('button[type="submit"]', {
      hasText: "Save",
    });
    await saveSchema.click();
    await expect(saveSchema).toBeDisabled();
    const saved = await api.call<{ fields: object[] }>(
      "GET",
      `/schema/${schema}`,
    );
    expect(saved.fields).toContainEqual(
      expect.objectContaining({
        name: "title",
        validation: {
          min_length: 3,
          max_length: 5,
          pattern: "^[a-z]+$",
          message: "Use small letters only",
        },
      }),
    );

    await page.goto(`/dash/content/${schema}/create`);
    await page.locator("#title").fill("Too long");
    await save(page, "Create");
    await expect(errorOf(page, "title")).toContainText(
      "Title must have at most 5 characters",
    );
    await expect(errorOf(page, "title")).toContainText(
      "Use small letters only",
    );
    await expect(page.locator("#title")).toBeFocused();

    await page.locator("#title").fill("fine");
    await expect(errorOf(page, "title")).toBeHidden();
    await save(page, "Create");
    await expect(page.getByText(/saved successfully/).first()).toBeVisible();
    const { items } = await api.call<{ items: object[] }>(
      "GET",
      `/content/${schema}`,
    );
    expect(items).toEqual([expect.objectContaining({ title: "fine" })]);
  });

  test("a mistake that only the server finds is shown at its field", async ({
    authenticatedPage: page,
    api,
  }) => {
    const schema = await api.createSchema([
      { type: "string", name: "title", label: "Title" },
      {
        type: "string",
        name: "code",
        label: "Code",
        // The browser does not know the flag at the start.
        validation: { pattern: "(?i)^[a-f]+$", message: "Use a to f" },
      },
    ]);
    const { id } = await api.call("POST", `/content/${schema}`, {
      title: "One",
      code: "abc",
    });
    await page.goto(`/dash/content/${schema}/edit?id=${id}`);
    await page.locator("#title").fill("Two");
    await page.locator("#code").fill("xyz");
    await save(page, "Update");
    await expect(errorOf(page, "code")).toHaveText("Use a to f");
    await expect(page.locator("#code")).toBeFocused();
    await expect(page.locator("#title")).toHaveValue("Two");

    await page.locator("#code").fill("ABC");
    await expect(errorOf(page, "code")).toBeHidden();
    await save(page, "Update");
    await expect(page.getByText(/saved successfully/).first()).toBeVisible();
    expect(await api.call("GET", `/content/${schema}/${id}`)).toMatchObject({
      title: "Two",
      code: "ABC",
    });
  });

  test("a pattern that is hard to check does not stop the page", async ({
    authenticatedPage: page,
    api,
  }) => {
    const schema = await api.createSchema([
      {
        type: "string",
        name: "title",
        label: "Title",
        validation: { pattern: "^(a+)+$" },
      },
    ]);
    await page.goto(`/dash/content/${schema}/create`);
    await page.locator("#title").fill("a".repeat(5000) + "!");
    await save(page, "Create");
    await expect(errorOf(page, "title")).toHaveText(
      "Title does not have the expected format",
      { timeout: 5000 },
    );
  });
});
