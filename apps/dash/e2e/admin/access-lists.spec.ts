import { test, expect } from '@playwright/test';

import {
  createAdminApi,
  signedInContext,
  uniqueName,
  type AdminApi,
} from '../fixtures/api';

test.describe('Users and roles', () => {
  let admin: AdminApi;
  test.beforeAll(async () => {
    admin = await createAdminApi();
  });
  test.afterAll(() => admin.dispose());

  test('a long relation is counted as "3+", and removing a user asks first', async ({
    browser,
  }) => {
    const name = uniqueName('count');
    const role = await admin.createRole(name, []);
    const users = [0, 1, 2, 3].map((i) => `${name}u${i}`);
    for (const user of users) await admin.createUser(user, [role.id]);

    const context = await signedInContext(browser, 'admin', '123');
    const page = await context.newPage();
    await page.goto('/dash/roles');
    const row = page
      .locator('[data-slot="table-row"]')
      .filter({ hasText: name });
    await expect(row.getByText('3+', { exact: true })).toBeVisible();
    await row.getByRole('button').last().click();
    await expect(page.getByRole('menuitem', { name: 'Edit' })).toBeVisible();
    await expect(page.getByRole('menuitem', { name: 'Delete' })).toHaveCount(0);

    await page.goto(`/dash/roles/edit?id=${role.id}`);
    const remove = page.getByRole('button', {
      name: new RegExp(`^Remove ${users[0]}`),
    });
    await remove.click();
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(remove).toBeVisible();
    await remove.click();
    await page.getByRole('button', { name: 'Remove', exact: true }).click();
    await expect(remove).toHaveCount(0);
    await context.close();
  });
});
