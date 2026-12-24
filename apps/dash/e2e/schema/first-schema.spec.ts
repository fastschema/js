import { randomUUID } from "node:crypto";

import { expect, test } from "../fixtures/api.fixture";

test("a first schema with a choice and a relation needs no second try", async ({
  authenticatedPage: page,
  api,
}) => {
  const category = await api.createSchema([{ type: "string", name: "name" }]);
  const name = `e${randomUUID().slice(0, 8)}`;
  api.cleanUpSchema(name);
  const dialog = page.getByRole("dialog");
  const palette = (type: string) =>
    page.getByRole("button", { name: type, exact: true }).first().click();
  const fill = async (field: string, label: string) => {
    await dialog.getByLabel("Name", { exact: true }).fill(field);
    await dialog.getByLabel("Label", { exact: true }).fill(label);
  };
  const save = async () => {
    await dialog.getByRole("button", { name: "Save" }).click();
    await expect(dialog).toBeHidden();
  };

  await page.goto("/dash/schemas/new");
  await expect(page.getByText(/^No fields yet/)).toBeVisible();
  await page.getByRole("button", { name: "Edit schema name" }).click();
  await page.getByRole("textbox", { name: "schema name" }).fill(name);
  await page.keyboard.press("Enter");

  await palette("Short text");
  await page.getByLabel("Field name").fill("title");
  await page.keyboard.press("Enter");

  await palette("Enum");
  await fill("status", "Status");
  await dialog.getByRole("button", { name: "Add Enum Item" }).click();
  for (const input of await dialog.locator('input[name^="enums"]').all()) {
    await input.fill("open");
  }
  await save();

  await palette("Relation");
  await dialog.getByRole("combobox", { name: "Relation schema" }).click();
  await page.getByRole("option", { name: category }).click();
  await dialog
    .getByRole("radio", { name: `Each ${name} has one ${category}` })
    .first()
    .click();
  await dialog.getByLabel(/^Relation field/).fill("events");
  await fill("category", "Category");
  await save();

  await page.locator('button[type="submit"]').click();
  await expect(page).toHaveURL(new RegExp(`schema=${name}`));
  const saved = await api.call<{
    namespace: string;
    fields: { name: string }[];
  }>("GET", `/schema/${name}`);
  expect(saved.namespace).toBe(name);
  expect(saved.fields.map((f) => f.name)).toEqual(
    expect.arrayContaining(["title", "status", "category"]),
  );
});
