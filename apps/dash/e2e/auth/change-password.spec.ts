import { test, expect, type Page } from '@playwright/test';

import {
  createAdminApi,
  signedInContext,
  TEST_PASSWORD,
  uniqueName,
  type AdminApi,
} from '../fixtures/api';

const NEW_PASSWORD = 'New-pass-456';

const change = async (page: Page, current: string) => {
  await page.getByLabel('Current password', { exact: true }).fill(current);
  await page.getByLabel('New password', { exact: true }).fill(NEW_PASSWORD);
  await page.getByLabel('Confirm new password').fill(NEW_PASSWORD);
  await page.getByRole('button', { name: 'Change password' }).click();
};

test.describe('Change of the own password', () => {
  let admin: AdminApi;
  test.beforeAll(async () => {
    admin = await createAdminApi();
  });
  test.afterAll(() => admin.dispose());

  /** A user who may not edit users, so the form is the only way. */
  const createUser = async () => {
    const name = uniqueName('password');
    const role = await admin.createRole(name, [
      { resource: 'api.config', value: 'allow' },
    ]);
    await admin.createUser(name, [role.id]);
    return name;
  };

  test('leads to the login with the new password', async ({ browser }) => {
    const name = await createUser();
    const context = await signedInContext(browser, name);
    const page = await context.newPage();
    await page.goto('/dash/account');

    await change(page, 'Wrong-pass-1');
    await expect(page.getByRole('main').getByRole('alert')).toBeVisible();
    await expect(page).toHaveURL(/\/account/);

    await change(page, TEST_PASSWORD);
    await expect(
      page.getByText('Password changed. Sign in with the new password.'),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByText('Session expired')).toHaveCount(0);

    await page.locator('input[name="login"]').fill(name);
    await page.locator('input[name="password"]').fill(NEW_PASSWORD);
    await page.getByRole('button', { name: 'Login', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: /^Welcome back, / }),
    ).toBeVisible();
    await context.close();
  });

  test('says how long to wait after too many attempts', async ({ browser }) => {
    const context = await signedInContext(browser, await createUser());
    const page = await context.newPage();
    await page.route('**/api/auth/local/password/change', (route) =>
      route.fulfill({
        status: 429,
        headers: { 'Retry-After': '2' },
        json: { error: { code: '429', message: 'Too many attempts' } },
      }),
    );
    await page.goto('/dash/account');
    await change(page, 'Wrong-pass-1');
    const main = page.getByRole('main');
    await expect(main.getByRole('alert')).toHaveText('Too many attempts');
    await expect(
      main.getByRole('button', { name: /^Try again in \d s$/ }),
    ).toBeDisabled();
    await expect(
      main.getByRole('button', { name: 'Change password' }),
    ).toBeEnabled();
    await context.close();
  });

  test('is not offered to accounts of a social provider', async ({
    browser,
  }) => {
    const context = await signedInContext(browser, await createUser());
    const page = await context.newPage();
    await page.route('**/api/auth/me', async (route) => {
      const response = await route.fetch();
      const { data } = await response.json();
      await route.fulfill({ response, json: { data: { ...data, provider: 'github' } } });
    });
    await page.goto('/dash/account');
    await expect(page.getByRole('main').getByText('Username')).toBeVisible();
    await expect(page.getByLabel('Current password')).toHaveCount(0);
    await context.close();
  });
});
