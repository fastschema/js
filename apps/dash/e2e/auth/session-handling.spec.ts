import { test, expect, type Page } from '@playwright/test';

import {
  createAdminApi,
  signedInContext,
  TEST_PASSWORD,
  uniqueName,
  type AdminApi,
} from '../fixtures/api';

const login = async (page: Page, name: string, password = TEST_PASSWORD) => {
  await page.locator('input[name="login"]').fill(name);
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole('button', { name: 'Login' }).click();
};

const logout = async (page: Page, name: string) => {
  await page.getByRole('button', { name: `${name}@example.com` }).click();
  await page.getByRole('menuitem', { name: 'Log out' }).click();
  await expect(page.locator('input[name="login"]')).toBeVisible();
};

// Every test signs in as a user of its own, so none ends the shared session.
test.describe('Session handling', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  let admin: AdminApi;
  let rootRole: string;
  test.beforeAll(async () => {
    admin = await createAdminApi();
    const { items } = await admin.call<{ items: { id: string }[] }>(
      'GET',
      '/content/role?select=id&filter={"root":true}',
    );
    rootRole = items[0].id;
  });
  test.afterAll(() => admin.dispose());

  const createRootUser = async () => {
    const name = uniqueName('session');
    const { id } = await admin.createUser(name, [rootRole]);
    return { name, id };
  };

  test('an account without access gets an explanation', async ({ page }) => {
    const name = uniqueName('noaccess');
    const role = await admin.createRole(name, [
      { resource: 'api.content.tag.list', value: 'allow' },
    ]);
    await admin.createUser(name, [role.id]);

    await page.goto('/dash/login');
    await login(page, name);
    await expect(
      page.getByText('Your account has no access to the dashboard'),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Log out' }).click();
    await expect(page.locator('input[name="login"]')).toBeVisible();
  });

  test('a new own password leads to the login page', async ({ browser }) => {
    const { name, id } = await createRootUser();
    const context = await signedInContext(browser, name);
    const page = await context.newPage();
    await page.goto(`/dash/users/edit?id=${id}`);
    await page.locator('input[name="password"]').fill('New-pass-456');
    await page
      .locator('input[name="password_confirmation"]')
      .fill('New-pass-456');
    await page.getByRole('button', { name: 'Update' }).click();
    await expect(
      page.getByText('Password changed. Sign in with the new password.'),
    ).toBeVisible();
    await expect(page.getByText('Session expired')).toHaveCount(0);
    await login(page, name, 'New-pass-456');
    await expect(page.getByRole('heading', { name: /^Welcome back, / })).toBeVisible();
    await context.close();
  });

  for (const locks of [true, false]) {
    test(`two tabs refresh at the same moment ${locks ? 'with' : 'without'} locks`, async ({
      browser,
    }) => {
      const { name } = await createRootUser();
      const context = await signedInContext(browser, name);
      if (!locks) {
        await context.addInitScript(() => {
          Object.defineProperty(navigator, 'locks', { value: undefined });
        });
      }
      const pages = [await context.newPage(), await context.newPage()];
      for (const page of pages) {
        await page.goto('/dash/users');
        await expect(page.getByRole('main').getByText('@example.com').first()).toBeVisible();
      }

      // The access token stops working in both tabs.
      const cookies = await context.cookies();
      const token = cookies.find((cookie) => cookie.name === 'token')!;
      await context.addCookies([{ ...token, value: 'expired' }]);
      let refreshes = 0;
      let release = () => {};
      const bothSent = new Promise<void>((resolve) => (release = resolve));
      await context.route('**/api/auth/token/refresh', async (route) => {
        refreshes += 1;
        if (locks || refreshes === 2) release();
        await bothSent;
        await route.continue();
      });
      await Promise.all(
        pages.map((page) => page.getByRole('link', { name: 'Files' }).click()),
      );
      for (const page of pages) {
        await expect(page.locator('[data-file-id]').first()).toBeVisible();
        await expect(page.getByText('Session expired')).toHaveCount(0);
      }
      expect(refreshes).toBe(locks ? 1 : 2);
      await context.close();
    });
  }

  test('an ended session asks to sign in and returns to the page', async ({
    browser,
  }) => {
    const { name, id } = await createRootUser();
    const context = await signedInContext(browser, name);
    const page = await context.newPage();
    await page.goto(`/dash/users/edit?id=${id}`);
    await expect(page.locator('input[name="email"]')).toBeVisible();
    await context.addCookies(
      (await context.cookies()).map((cookie) => ({
        ...cookie,
        value: 'ended',
      })),
    );
    await page.getByRole('link', { name: 'Files' }).hover();
    await page.getByRole('link', { name: 'Users', exact: true }).first().click();

    const dialog = page.getByRole('alertdialog');
    const signIn = dialog.getByRole('button', { name: 'Sign in again' });
    await expect(signIn).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(
      dialog.getByRole('button', { name: 'Stay on this page' }),
    ).toBeFocused();
    const { pathname, search } = new URL(page.url());
    await signIn.click();
    await login(page, name);
    await expect(page).toHaveURL(
      (url) => url.pathname === pathname && url.search === search,
    );
    await context.close();
  });

  test('a login returns to a page with a search', async ({ page }) => {
    const { name, id } = await createRootUser();
    await page.goto(`/dash/users/edit?id=${id}`);
    await login(page, name);
    await expect(page.locator('input[name="email"]')).toHaveValue(
      `${name}@example.com`,
    );
  });

  test('Back after the logout does not show the page again', async ({
    browser,
  }) => {
    const { name } = await createRootUser();
    const context = await signedInContext(browser, name);
    const page = await context.newPage();
    await page.goto('/dash/users');
    await expect(page.getByRole('heading', { name: 'Users' })).toBeVisible();
    await logout(page, name);
    await page.goBack();
    await expect(page.locator('input[name="login"]')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Users' })).toHaveCount(0);
    await context.close();
  });

  test('an error of the server at start is not a logout', async ({
    browser,
  }) => {
    const { name } = await createRootUser();
    const context = await signedInContext(browser, name);
    const page = await context.newPage();
    let status = 500;
    await page.route('**/api/config', (route) =>
      status === 500
        ? route.fulfill({ status, json: { error: { message: 'boom' } } })
        : route.continue(),
    );
    await page.goto('/dash/users');
    await expect(page.getByText('Cannot load the dashboard')).toBeVisible();
    await expect(page).toHaveURL(/\/dash\/users$/);
    status = 200;
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(page.getByRole('heading', { name: 'Users' })).toBeVisible();
    await context.close();
  });
});
