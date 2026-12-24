import { test, expect } from '../fixtures/auth.fixture';
import { RolesPage, UsersPage } from '../pages';

test.describe('User Role Permissions Integration', () => {
  for (const [path, heading] of [
    ['users', 'Users'],
    ['roles', 'Roles'],
    ['schemas', 'Schemas Settings'],
  ]) {
    test(`admin can access ${path} page`, async ({
      authenticatedPage: page,
    }) => {
      await page.goto(`/dash/${path}`);
      await expect(
        page.getByRole('heading', { level: 1, name: heading }),
      ).toBeVisible();
      await expect(
        page.getByRole('main').getByRole('link', { name: /^Create/ }),
      ).toBeVisible();
    });
  }

  test('navigation between users and roles works', async ({
    authenticatedPage: page,
  }) => {
    await new UsersPage(page).navigate();
    const sidebar = page.locator('[data-slot="sidebar"]');
    await sidebar.getByRole('link', { name: 'Roles & Permissions' }).click();
    await new RolesPage(page).expectRoleInList('Admin');
    await sidebar.getByRole('link', { name: 'Users', exact: true }).click();
    await expect(page).toHaveURL(/\/users/);
    await expect(
      page.getByRole('main').getByRole('button', { name: 'Username' }),
    ).toBeVisible();
  });
});
