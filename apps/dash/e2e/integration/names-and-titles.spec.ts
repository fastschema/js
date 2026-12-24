import { createAdminApi, uniqueName } from '../fixtures/api';
import { expect, test } from '../fixtures/auth.fixture';

import type { Page } from '@playwright/test';

const h1 = (page: Page) => page.getByRole('heading', { level: 1 });

test.describe('Names and tab titles', () => {
  test.beforeEach(({ page }) =>
    page.route('**/api/config/brand', (route) =>
      route.fulfill({ json: { data: { name: 'Acme' } } }),
    ),
  );

  for (const name of [
    'Files',
    'Schemas',
    'Users',
    'Roles & Permissions',
    'Activity',
  ]) {
    test(`${name} has one name everywhere`, async ({
      authenticatedPage: page,
    }) => {
      await page
        .getByRole('navigation', { name: 'Main' })
        .getByRole('link', { name, exact: true })
        .click();
      await expect(h1(page)).toHaveText(name);
      await expect(
        page
          .getByRole('navigation', { name: 'breadcrumb' })
          .locator('[aria-current="page"]'),
      ).toHaveText(name);
      await expect(page).toHaveTitle(`${name} - Acme`);
    });
  }

  test('the tab of an edited user starts with its name', async ({
    authenticatedPage: page,
  }) => {
    await page.goto('/dash/users');
    const user = page.getByRole('main').getByTitle(/^Edit /).first();
    const name = await user.innerText();
    await user.click();
    await expect(page).toHaveTitle(`${name} - Users - Acme`);
  });

  test('the tab of a record starts with its label, not its id', async ({
    authenticatedPage: page,
  }) => {
    await page.goto('/dash/content/product');
    const record = page
      .getByRole('main')
      .getByRole('link', { name: /^Product \d+$/ })
      .first();
    const name = await record.innerText();
    await record.click();
    await expect(page).toHaveTitle(`${name} - Product - Acme`);
  });

  test('a schema name with an underscore reads like in the menu', async ({
    authenticatedPage: page,
  }) => {
    const admin = await createAdminApi();
    const schema = await admin.createSchema([{ type: 'string', name: 'title' }], {
      name: `extra_${uniqueName('s')}`,
    });
    try {
      await page.goto(`/dash/content/${schema}`);
      await expect(h1(page)).toHaveText(/^Extra S/);
      await expect(page).toHaveTitle(/^Extra S\w+ - Acme$/);
    } finally {
      await admin.dispose();
    }
  });

  test('the dashboard names and counts like the other pages', async ({
    authenticatedPage: page,
  }) => {
    await page.goto('/dash/');
    await expect(page).toHaveTitle('Dashboard - Acme');
    const main = page.getByRole('main');
    await expect(main.getByRole('link', { name: 'Add user' })).toBeVisible();
    await expect(main.getByText(/invite/i)).toHaveCount(0);
    await expect(
      main.getByRole('link', { name: /^Roles & Permissions \d+$/ }),
    ).toBeVisible();

    const schemas = main.getByRole('link', { name: /^Schemas \d+$/ });
    const count = /\d+/.exec(await schemas.innerText())?.[0];
    await schemas.click();
    await expect(
      main.getByText(new RegExp(`^${count} schemas?$`)),
    ).toBeVisible();
  });

  test('pages without a session have a title and a main region', async ({
    page,
  }) => {
    await page.context().clearCookies();
    await page.goto('/dash/login');
    await expect(page).toHaveTitle('Log in - Acme');
    await expect(
      page.getByRole('main').getByRole('button', { name: 'Login' }),
    ).toBeVisible();

    await page.goto('/dash/setup');
    await expect(page).toHaveTitle('Setup - Acme');
    await expect(page.getByRole('main').getByRole('link')).toBeVisible();
  });

  test('the page for a failed start has a main region', async ({ page }) => {
    await page.route('**/api/config', (route) =>
      route.fulfill({
        status: 500,
        json: { error: { code: '500', message: 'Out of order' } },
      }),
    );
    await page.goto('/dash/');
    await expect(
      page.getByRole('main').getByRole('heading', { level: 1 }),
    ).toHaveText('Cannot load the dashboard');
  });
});
