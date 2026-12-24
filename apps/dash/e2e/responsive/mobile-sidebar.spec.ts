import { expect, test } from '../fixtures/auth.fixture';

test.use({ viewport: { width: 375, height: 667 } });

test('the mobile sidebar closes when a page opens', async ({
  authenticatedPage: page,
}) => {
  await page.goto('/dash/');
  await page.getByRole('button', { name: 'Toggle Sidebar' }).first().click();
  const sidebar = page.locator('[data-mobile="true"]');
  await sidebar.getByRole('link', { name: 'Users', exact: true }).click();

  await expect(page).toHaveURL(/\/dash\/users/);
  await expect(sidebar).toBeHidden();
  await expect(
    page.getByRole('heading', { level: 1, name: 'Users' }),
  ).toBeVisible();
});
