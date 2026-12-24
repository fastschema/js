import { test, expect } from '@playwright/test';

import {
  createAdminApi,
  signedInContext,
  uniqueName,
  type AdminApi,
} from '../fixtures/api';

const UNKNOWN_ID = '00000000-0000-7000-8000-000000000000';

test.describe('Pages that cannot be shown', () => {
  let admin: AdminApi;
  test.beforeAll(async () => {
    admin = await createAdminApi();
  });
  test.afterAll(() => admin.dispose());

  for (const [path, title] of [
    ['/nope', 'Page not found'],
    ['/users/edit', 'This address is not complete'],
    [`/users/edit?id=${UNKNOWN_ID}`, 'Record not found'],
    [`/roles/edit?id=${UNKNOWN_ID}`, 'Record not found'],
    [`/content/post/edit?id=${UNKNOWN_ID}`, 'Record not found'],
  ]) {
    test(`${path} explains it inside the layout`, async ({ browser }) => {
      const context = await signedInContext(browser, 'admin', '123');
      const page = await context.newPage();
      await page.goto(`/dash${path}`);
      const message = page.getByRole('alert');
      await expect(message.getByRole('heading', { name: title })).toBeVisible();
      await expect(message.getByRole('link', { name: 'Dashboard' })).toBeVisible();
      await expect(
        page.getByRole('link', { name: 'Files', exact: true }),
      ).toBeVisible();
      await context.close();
    });
  }

  test('a user without access to users sees the own account', async ({
    browser,
  }) => {
    const name = uniqueName('account');
    const role = await admin.createRole(name, [
      { resource: 'api.config', value: 'allow' },
    ]);
    const { id } = await admin.createUser(name, [role.id]);
    const context = await signedInContext(browser, name);
    const page = await context.newPage();
    await page.goto(`/dash/users/edit?id=${id}`);
    await expect(
      page.getByRole('heading', { name: 'You do not have access' }).last(),
    ).toBeVisible();

    await page.getByRole('button', { name: `${name}@example.com` }).click();
    await page.getByRole('menuitem', { name: 'Account' }).click();
    const main = page.getByRole('main');
    await expect(main.getByText(`${name}@example.com`)).toBeVisible();
    await expect(main.getByRole('link', { name: 'Edit' })).toHaveCount(0);

    // A panel that may not be read is left out, it does not load forever.
    await page.getByRole('link', { name: 'Dashboard' }).first().click();
    await expect(page.getByText('Quick actions')).toBeVisible();
    await expect(page.getByText('Content by type')).toHaveCount(0);
    await context.close();
  });
});
