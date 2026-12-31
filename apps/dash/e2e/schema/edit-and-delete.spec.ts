import { expect, test } from "../fixtures/api.fixture";

import type { Page } from "@playwright/test";

type SavedSchema = {
  label_field: string;
  fields: { name: string }[];
};

const openEditor = async (page: Page, schema: string) => {
  await page.goto(`/dash/schemas/edit?schema=${encodeURIComponent(schema)}`);
  await expect(
    page.getByRole("button", { name: "Edit schema name" }),
  ).toBeVisible();
};

const save = async (page: Page) => {
  const button = page
    .locator('button[type="submit"]')
    .filter({ hasText: "Save" });
  await button.click();
  await expect(button).toBeDisabled();
};

const editField = async (
  page: Page,
  label: string,
  name: string,
  newLabel: string,
) => {
  await page.getByRole("button", { name: label, exact: true }).click();
  // The editor moves the focus to the label once it is open.
  await expect(page.getByLabel("Field label")).toBeFocused();
  await page.getByLabel("Field name").fill(name);
  await page.getByLabel("Field label").fill(newLabel);
  await page.getByLabel("Field label").press("Enter");
};

const fields = [
  { type: "string", name: "title", label: "Title" },
  { type: "int", name: "seats", label: "Seats" },
];

test.describe("Schema editor and schema list", () => {
  test("a renamed label field is saved and keeps its content", async ({
    authenticatedPage: page,
    api,
  }) => {
    const schema = await api.createSchema(fields);
    const { id } = await api.call("POST", `/content/${schema}`, {
      title: "One",
    });
    await openEditor(page, schema);
    await editField(page, "Title", "headline", "Headline");
    await expect(page.getByText("Unsaved changes")).toBeVisible();
    await save(page);
    await expect(page.getByText("Unsaved changes")).toBeHidden();

    const saved = await api.call<SavedSchema>("GET", `/schema/${schema}`);
    expect(saved.label_field).toBe("headline");
    expect(await api.call("GET", `/content/${schema}/${id}`)).toMatchObject({
      headline: "One",
    });
  });

  test("an unsaved rename asks before the page is left", async ({
    authenticatedPage: page,
    api,
  }) => {
    const schema = await api.createSchema(fields);
    await openEditor(page, schema);
    await editField(page, "Seats", "places", "Places");
    await page.getByRole("link", { name: "Users", exact: true }).click();
    await page.getByRole("button", { name: "Keep editing" }).click();
    await expect(page).toHaveURL(/schemas\/edit/);
  });

  test("a schema with one field can be created", async ({
    authenticatedPage: page,
    api,
  }) => {
    const name = `t${Date.now()}`;
    api.cleanUpSchema(name);
    await page.goto("/dash/schemas/new");
    for (const [input, value] of [
      ["schema name", name],
      ["namespace", `${name}s`],
    ]) {
      await page.getByRole("button", { name: `Edit ${input}` }).click();
      await page.getByRole("textbox", { name: input }).fill(value);
      await page.getByRole("textbox", { name: input }).press("Enter");
    }
    await page.getByRole("button", { name: "Short text" }).last().click();
    await page.getByLabel("Field name").fill("title");
    await page.getByLabel("Field name").press("Enter");
    await page
      .locator('button[type="submit"]')
      .filter({ hasText: "Save" })
      .click();
    await expect(page).toHaveURL(new RegExp(`schemas/edit\\?schema=${name}`));
  });

  test("the editor follows a renamed schema", async ({
    authenticatedPage: page,
    api,
  }) => {
    const schema = await api.createSchema(fields);
    const renamed = `${schema}b`;
    api.cleanUpSchema(renamed);
    await openEditor(page, schema);
    await page.getByRole("button", { name: "Edit schema name" }).click();
    await page.getByRole("textbox", { name: "schema name" }).fill(renamed);
    await page.getByRole("textbox", { name: "schema name" }).press("Enter");
    await page
      .locator('button[type="submit"]')
      .filter({ hasText: "Save" })
      .click();
    await expect(page).toHaveURL(new RegExp(`schema=${renamed}$`));

    await editField(page, "Seats", "places", "Places");
    await save(page);
    await page.reload();
    await expect(
      page.getByRole("button", { name: "Places", exact: true }),
    ).toBeVisible();
  });

  test("a schema with a hyphen in its name can be edited", async ({
    authenticatedPage: page,
    api,
  }) => {
    const name = await api.createSchema(fields, {
      name: `my-page-${Date.now()}`,
    });
    await openEditor(page, name);
    await editField(page, "Seats", "places", "Places");
    await save(page);
    const saved = await api.call<SavedSchema>("GET", `/schema/${name}`);
    expect(saved.fields.map((f) => f.name)).toContain("places");
  });

  test("a column of the list view is moved with the keyboard", async ({
    authenticatedPage: page,
    api,
  }) => {
    const schema = await api.createSchema(fields);
    await openEditor(page, schema);
    await page.getByRole("tab", { name: "List View" }).click();
    const names = () =>
      page
        .getByRole("button", { name: /^Move / })
        .evaluateAll((handles) =>
          handles.map((handle) => handle.getAttribute("aria-label")),
        );
    await expect.poll(names).toContain("Move Title");
    const before = await names();
    const index = before.indexOf("Move Title");

    await page.getByRole("button", { name: "Move Title" }).focus();
    await page.keyboard.press("Space");
    await expect(page.getByText(/over droppable area title/)).toBeAttached();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByText(/over droppable area seats/)).toBeAttached();
    await page.keyboard.press("Space");
    await expect.poll(names).toEqual([
      ...before.slice(0, index),
      before[index + 1],
      "Move Title",
      ...before.slice(index + 2),
    ]);
  });

  test("an unknown schema is reported on the page", async ({
    authenticatedPage: page,
  }) => {
    await page.goto("/dash/schemas/edit?schema=no-such-schema");
    await expect(
      page.getByText("Schema no-such-schema not found"),
    ).toBeVisible();
  });

  test("a schema is deleted after its name was typed", async ({
    authenticatedPage: page,
    api,
  }) => {
    const target = await api.createSchema([fields[0]]);
    const other = await api.createSchema([
      fields[0],
      {
        type: "relation",
        name: "target",
        relation: {
          schema: target,
          field: "others",
          type: "o2m",
          owner: false,
          optional: true,
        },
      },
    ]);
    await page.goto("/dash/schemas");
    await page.getByRole("button", { name: "Content", exact: true }).click();
    const sidebarLink = page.locator(`a[href$="/content/${target}"]`);
    await expect(sidebarLink).toHaveCount(1);
    await expect(
      page.getByRole("button", { name: "Delete schema user" }),
    ).toHaveCount(0);

    await page.getByRole("button", { name: `Delete schema ${target}` }).click();
    const dialog = page.getByRole("alertdialog");
    await expect(dialog).toContainText(`${other}.target`);
    const confirm = dialog.getByRole("button", { name: "Delete schema" });
    await expect(confirm).toBeDisabled();
    await dialog.getByLabel(/to confirm/).fill(target);
    await confirm.click();

    await expect(dialog).toBeHidden();
    await expect(
      page.getByRole("button", { name: `Delete schema ${target}` }),
    ).toHaveCount(0);
    await expect(sidebarLink).toHaveCount(0);
    const saved = await api.call<SavedSchema>("GET", `/schema/${other}`);
    expect(saved.fields.map((f) => f.name)).not.toContain("target");
  });
});
