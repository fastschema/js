import { expect, test } from "../fixtures/auth.fixture";

test.describe("Focus after a dialog closes", () => {
  test("returns to the button that opened the delete dialog", async ({
    authenticatedPage: page,
  }) => {
    await page.goto("/dash/content/product");
    await page
      .getByRole("link", { name: /^Product \d/ })
      .first()
      .click();
    const remove = page.getByRole("button", { name: "Delete", exact: true });
    await remove.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("button", { name: "Cancel" })).toBeFocused();

    await page.keyboard.press("Enter");
    await expect(page.getByRole("alertdialog")).toBeHidden();
    await expect(remove).toBeFocused();
  });

  for (const [name, url] of [
    ["Select File", "/dash/content/product/create"],
    ["Filter", "/dash/content/product"],
    ["From URL", "/dash/files"],
    ["Details", "/dash/activity"],
  ]) {
    test(`returns to the "${name}" button`, async ({
      authenticatedPage: page,
    }) => {
      await page.goto(url);
      const opener = page
        .getByRole("main")
        .getByRole("button", { name, exact: true })
        .first();
      await opener.click();
      await page.getByRole("dialog").waitFor();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toBeHidden();
      await expect(opener).toBeFocused();
    });
  }

  test("the discard question names both answers", async ({
    authenticatedPage: page,
  }) => {
    await page.goto("/dash/content/product/create");
    const name = page.locator("#name");
    await name.fill("Half typed");
    const discard = page.getByRole("button", { name: "Discard", exact: true });
    await discard.click();
    await page.getByRole("button", { name: "Keep editing" }).click();
    await expect(name).toHaveValue("Half typed");
    await discard.click();
    await page.getByRole("button", { name: "Discard changes" }).click();
    await expect(name).toHaveValue("");
  });

  test("returns to the menu of the row", async ({
    authenticatedPage: page,
  }) => {
    await page.goto("/dash/content/product");
    const menu = page.getByRole("button", { name: "Row actions" }).nth(2);
    await menu.focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("button", { name: "Cancel" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(menu).toBeFocused();
  });

  test("stays in the confirmation of a field delete", async ({
    authenticatedPage: page,
  }) => {
    await page.goto("/dash/schemas/edit?schema=product");
    const remove = page.getByRole("button", { name: "Delete field" }).first();
    await remove.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("button", { name: "Cancel" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(remove).toBeFocused();
  });
});
