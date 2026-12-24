import { test, expect } from '@playwright/test';

import { signedInContext } from '../fixtures/api';

test('the filters of the activity log survive a reload', async ({
  browser,
}) => {
  const context = await signedInContext(browser, 'admin', '123');
  const page = await context.newPage();
  await page.goto('/dash/activity');
  await page.getByLabel('Schema', { exact: true }).fill('user');
  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(page).toHaveURL(/schema=user/);

  await page.reload();
  await expect(page.getByLabel('Schema', { exact: true })).toHaveValue('user');
  const rows = page.locator('[data-slot="table-body"] [data-slot="table-row"]');
  await expect(rows.first()).toContainText('user');
  await context.close();
});

test('an unknown user name is explained and changes no result', async ({
  browser,
}) => {
  const context = await signedInContext(browser, 'admin', '123');
  const page = await context.newPage();
  await page.goto('/dash/activity');
  await page.getByRole('textbox', { name: 'User' }).fill('nobody-here');
  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(page.getByText('No user has this name or email')).toBeVisible();
  await expect(page).not.toHaveURL(/actor=/);
  await context.close();
});
