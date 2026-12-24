import { expect, test } from "../fixtures/api.fixture";

import type { AdminApi } from "../fixtures/api.fixture";
import type { Page } from "@playwright/test";

const fields = [
  { type: "string", name: "title", sortable: true, filterable: true },
  { type: "int", name: "views", sortable: true, filterable: true },
];

/** Records with 1 to `count` views, in an order that differs from the values. */
const fill = async (api: AdminApi, schema: string, count: number) => {
  for (let i = 0; i < count; i++) {
    const views = ((i * 7) % count) + 1;
    await api.call("POST", `/content/${schema}`, {
      title: `item-${views}`,
      views,
    });
  }
};

const titles = (page: Page) =>
  page.locator('[data-slot="table-row"] a[title^="Edit"]').filter({
    hasText: "item-",
  });

const sortBy = async (page: Page, column: string, order: "Asc" | "Desc") => {
  await page.getByRole("button", { name: column, exact: true }).click();
  await page.getByRole("menuitem", { name: order }).click();
};

test.describe("Content list", () => {
  test("sorts all records and keeps the order in the address", async ({
    authenticatedPage: page,
    api,
  }) => {
    const schema = await api.createSchema(fields);
    await fill(api, schema, 12);
    await page.goto(`/dash/content/${schema}?page=2`);
    await expect(titles(page)).toHaveCount(2);

    await sortBy(page, "Views", "Asc");
    await expect(page).toHaveURL(/sort=views/);
    await expect(titles(page)).toHaveText(
      Array.from({ length: 10 }, (_, i) => `item-${i + 1}`),
    );
    await page.getByRole("button", { name: "Go to next page" }).click();
    await expect(titles(page)).toHaveText(["item-11", "item-12"]);
    await page.reload();
    await expect(titles(page)).toHaveText(["item-11", "item-12"]);

    await sortBy(page, "Created At", "Desc");
    await expect(page).toHaveURL(/sort=-created_at/);
    // The last one that was created.
    await expect(titles(page).first()).toHaveText("item-6");
  });

  test("goes to the last page when the last rows are deleted", async ({
    authenticatedPage: page,
    api,
  }) => {
    const schema = await api.createSchema(fields);
    await fill(api, schema, 11);
    await page.goto(`/dash/content/${schema}?page=2`);
    await expect(titles(page)).toHaveCount(1);
    await page.getByRole("checkbox", { name: "Select row" }).click();
    await page.getByRole("button", { name: "Delete", exact: true }).click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Delete 1" })
      .click();
    await expect(titles(page)).toHaveCount(10);
    await expect(page.getByText("Page 1 of 1")).toBeVisible();
  });

  test("the filter button, the dialog and the list always agree", async ({
    authenticatedPage: page,
    api,
  }) => {
    const schema = await api.createSchema(fields);
    await fill(api, schema, 5);
    const button = page.getByRole("button", { name: /^Filter/ });
    const dialog = page.getByRole("dialog");
    const filter = (value: object) =>
      `/dash/content/${schema}?filter=${encodeURIComponent(JSON.stringify(value))}`;

    await page.goto(filter({ views: 3 }));
    await expect(titles(page)).toHaveText(["item-3"]);
    await expect(button).toHaveText("Filter1");
    await button.click();
    await dialog.getByRole("spinbutton").fill("4");
    await dialog.getByRole("button", { name: "Apply filters" }).click();
    await expect(titles(page)).toHaveText(["item-4"]);

    await page.goBack();
    await expect(titles(page)).toHaveText(["item-3"]);
    await button.click();
    await expect(dialog.getByRole("spinbutton")).toHaveValue("3");
    await page.keyboard.press("Escape");

    await page.goto(filter({ views: 99 }));
    await page.getByRole("button", { name: "Clear filters" }).click();
    await expect(titles(page)).toHaveCount(5);
    await expect(button).toHaveText("Filter");
  });

  test("a between filter on dates can be opened after a reload", async ({
    authenticatedPage: page,
    api,
  }) => {
    const schema = await api.createSchema([
      ...fields,
      { type: "time", name: "starts_at", filterable: true },
    ]);
    await api.call("POST", `/content/${schema}`, {
      title: "item-1",
      starts_at: "2026-03-04T05:00:00Z",
    });
    const value = {
      starts_at: { $gte: "2026-03-01T12:00:00Z", $lte: "2026-03-09T12:00:00Z" },
    };
    await page.goto(
      `/dash/content/${schema}?filter=${encodeURIComponent(JSON.stringify(value))}`,
    );
    await expect(titles(page)).toHaveText(["item-1"]);
    await page.getByRole("button", { name: /^Filter/ }).click();
    const from = page.getByRole("button", { name: /Mar 1, 2026/ });
    await from.click();
    await expect(page.locator('input[type="time"]')).toBeVisible();
  });
});

test.describe("Relation picker", () => {
  test("selects records from two pages, adds one later and opens one", async ({
    authenticatedPage: page,
    context,
    api,
  }) => {
    const target = await api.createSchema(fields);
    await fill(api, target, 12);
    const owner = await api.createSchema([
      { type: "string", name: "title" },
      {
        type: "relation",
        name: "items",
        label: "Items",
        relation: {
          schema: target,
          field: "owners",
          type: "m2m",
          owner: false,
          optional: true,
        },
      },
    ]);
    const dialog = page.getByRole("dialog");
    const checkboxes = dialog.getByRole("checkbox", { name: "Select row" });
    const open = () =>
      page.getByRole("button", { name: "Select Items" }).click();
    const badges = page.getByRole("button", { name: /^Remove item-/ });

    await page.goto(`/dash/content/${owner}/create`);
    await page.locator("#title").fill("One");
    await open();
    await expect(checkboxes).toHaveCount(10);
    await checkboxes.nth(0).click();
    await dialog.getByRole("button", { name: "Go to next page" }).click();
    await expect(checkboxes).toHaveCount(2);
    await checkboxes.nth(0).click();
    await dialog.getByRole("button", { name: "Confirm (2)" }).click();
    await expect(badges).toHaveCount(2);

    await open();
    await expect(checkboxes.nth(0)).toBeChecked();
    const link = dialog.locator('[data-slot="table-row"] a').first();
    const [popup] = await Promise.all([
      context.waitForEvent("page"),
      link.click(),
    ]);
    await expect(popup.locator("#title")).toHaveValue(/item-/);
    await popup.close();
    await checkboxes.nth(1).click();
    await dialog.getByRole("button", { name: "Confirm (3)" }).click();
    await expect(badges).toHaveCount(3);

    await page.getByRole("button", { name: "Create", exact: true }).click();
    await expect(page).toHaveURL(/\/edit\?id=/);
    await expect(page.getByText("(3 items)")).toBeVisible();
  });

  test("a detach and a replaced record can be undone", async ({
    authenticatedPage: page,
    api,
  }) => {
    const target = await api.createSchema([{ type: "string", name: "name" }]);
    const relation = (name: string, type: string) => ({
      type: "relation",
      name,
      label: name,
      relation: {
        schema: target,
        field: `${name}_of`,
        type,
        owner: false,
        optional: true,
      },
    });
    const owner = await api.createSchema([
      { type: "string", name: "title" },
      relation("many", "m2m"),
      relation("single", "o2m"),
    ]);
    const [first, second] = await Promise.all(
      ["first", "second"].map((name) =>
        api.call("POST", `/content/${target}`, { name }),
      ),
    );
    const { id } = await api.call("POST", `/content/${owner}`, {
      title: "One",
      many: [{ id: first.id }, { id: second.id }],
      single: { id: first.id },
    });
    const undo = () =>
      page.getByRole("button", { name: "Undo" }).first().click();

    await page.goto(`/dash/content/${owner}/edit?id=${id}`);
    await expect(page.getByText(/are saved at once/)).toHaveCount(2);
    const detach = page.getByRole("button", { name: "Detach second" });
    await detach.click();
    await expect(page.getByText("1 record detached")).toBeVisible();
    await expect(detach).toBeHidden();
    await undo();
    await expect(page.getByText("1 record attached")).toBeVisible();
    await expect(detach).toBeVisible();

    await page.getByRole("button", { name: "Manage single" }).click();
    const dialog = page.getByRole("dialog");
    await dialog
      .locator('[data-slot="table-row"]', { hasText: "second" })
      .getByRole("checkbox")
      .click();
    await dialog.getByRole("button", { name: "Attach" }).click();
    await expect(page.getByText("1 record attached")).toHaveCount(2);
    await page.keyboard.press("Escape");
    await expect(
      page.getByRole("button", { name: "Detach second" }),
    ).toHaveCount(2);
    await undo();
    await expect(
      page.getByRole("button", { name: "Detach first" }),
    ).toHaveCount(2);
    const saved = await api.call<{
      single: { name: string };
      many: object[];
    }>("GET", `/content/${owner}/${id}?select=many.name,single.name`);
    expect(saved.single.name).toBe("first");
    expect(saved.many).toHaveLength(2);
  });
});
