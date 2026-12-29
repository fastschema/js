import { test, expect } from '@playwright/test';

test('a provider has a button with its label', async ({ browser }) => {
  const context = await browser.newContext({
    storageState: { cookies: [], origins: [] },
    viewport: { width: 360, height: 740 },
  });
  const page = await context.newPage();
  const label = 'ACME iT, a company with a very long name for a button';
  await page.route('**/api/auth/methods', (route) =>
    route.fulfill({
      json: {
        data: {
          providers: ['google', 'corp'],
          provider_labels: { corp: label },
          local: true,
          otp: false,
          recovery: '',
        },
      },
    }),
  );
  await page.route('**/api/auth/corp/login?web=1', (route) =>
    route.fulfill({ contentType: 'text/html', body: 'the provider' }),
  );
  await page.goto('/dash/login');
  await expect(
    page.getByRole('button', { name: 'Login with google' }),
  ).toBeVisible();
  const button = page.getByRole('button', { name: `Login with ${label}` });
  await expect(button).toBeVisible();
  const width = await page.evaluate(() => document.body.scrollWidth);
  expect(width).toBeLessThanOrEqual(360);

  await button.click();
  await expect(page.getByText('the provider')).toBeVisible();
  await context.close();
});
