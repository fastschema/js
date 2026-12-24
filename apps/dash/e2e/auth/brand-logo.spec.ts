import { test, expect } from '@playwright/test';

test('a logo with only a viewBox is visible', async ({ browser }) => {
  const context = await browser.newContext({
    storageState: { cookies: [], origins: [] },
  });
  const page = await context.newPage();
  await page.route('**/api/config/brand', (route) =>
    route.fulfill({
      json: {
        data: {
          name: 'Acme',
          logo: '<svg viewBox="0 0 10 10"><rect width="10" height="10"/></svg>',
        },
      },
    }),
  );
  await page.goto('/dash/login');
  const logo = page.locator('svg[viewBox="0 0 10 10"]');
  await expect(logo).toBeVisible();
  const box = await logo.boundingBox();
  expect(box?.width).toBeGreaterThan(15);
  expect(box?.height).toBeGreaterThan(15);
  await context.close();
});
