import { chromium, type FullConfig } from '@playwright/test';

import { ensureTestData } from './fixtures/test-data';

const AUTH_FILE = 'e2e/.auth/user.json';

async function globalSetup(config: FullConfig) {
  await ensureTestData();

  const { baseURL } = config.projects[0].use;
  const browser = await chromium.launch();
  const context = await browser.newContext();
  const page = await context.newPage();

  // Navigate to login
  await page.goto(`${baseURL}/dash/login`);
  await page.waitForLoadState('networkidle');

  // Fill login form
  await page.locator('input[name="login"]').fill('admin');
  await page.locator('input[name="password"]').fill('123');
  await page.getByRole('button', { name: 'Login', exact: true }).click();

  // Wait for redirect away from login
  await page.waitForURL((url) => !url.pathname.includes('/login'), {
    timeout: 15000,
  });

  // Wait for any async operations to complete (token storage)
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(500);

  // Save storage state
  await context.storageState({ path: AUTH_FILE });

  await browser.close();
}

export default globalSetup;
