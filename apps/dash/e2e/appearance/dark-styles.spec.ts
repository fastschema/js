import { expect, test } from "@playwright/test";

test.use({ colorScheme: "dark", storageState: { cookies: [], origins: [] } });

test("dark mode applies the component styles, not only the colours", async ({
  page,
}) => {
  await page.goto("/dash/login");
  const input = page.locator('input[name="login"]');
  await input.waitFor();
  await expect(page.locator("html")).toHaveClass(/dark/);

  // `dark:bg-input/30` paints the field; without the variant it is transparent.
  const background = await input.evaluate(
    (el) => getComputedStyle(el).backgroundColor,
  );
  expect(background).not.toBe("rgba(0, 0, 0, 0)");
});
