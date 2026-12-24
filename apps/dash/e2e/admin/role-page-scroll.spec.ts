import { test, expect } from '../fixtures/auth.fixture';

test('the permissions of a role stay below the page header when scrolled', async ({
  authenticatedPage: page,
}) => {
  await page.setViewportSize({ width: 1440, height: 600 });
  await page.goto('/dash/roles/create');
  const add = page.getByRole('button', { name: 'Add permissions' });
  await expect(add).toBeVisible();
  await page.mouse.move(700, 400);
  await page.mouse.wheel(0, 2000);
  const header = page.locator('[data-slot="page-header"]');
  await expect
    .poll(async () => (await header.boundingBox())!.height)
    .toBeLessThan(60);
  const bottom = await header.evaluate(
    (el) => el.getBoundingClientRect().bottom,
  );
  expect((await add.boundingBox())!.y).toBeGreaterThanOrEqual(bottom);
});
