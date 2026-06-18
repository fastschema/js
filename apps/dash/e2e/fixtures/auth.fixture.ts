import { test as base, type Page } from '@playwright/test';

export interface AuthFixture {
  authenticatedPage: Page;
  login: (page: Page, username?: string, password?: string) => Promise<void>;
}

/**
 * Login helper function for manual authentication in tests.
 * For most tests, use the global setup which pre-authenticates via storageState.
 */
async function login(
  page: Page,
  username: string = 'admin',
  password: string = '123'
): Promise<void> {
  await page.goto('/dash/login');
  await page.waitForLoadState('networkidle');

  // Fill login form (field name is "login", label is "Email")
  await page.locator('input[name="login"]').fill(username);
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole('button', { name: /login/i }).click();

  // Wait for redirect away from login page. A negative-lookahead regex does NOT
  // work here (it matches the login URL at end-of-string), so use a predicate
  // that genuinely asserts the path no longer contains "/login".
  await page.waitForURL((url) => !url.pathname.includes('/login'), {
    timeout: 15000,
  });

  // Wait for auth state to settle (cookies + SDK sync)
  await page.waitForLoadState('networkidle');
}

export const test = base.extend<AuthFixture>({
  /**
   * Provides a page that is already authenticated.
   * Uses global setup storageState for efficiency.
   * Falls back to manual login if storage state is missing.
   */
  authenticatedPage: async ({ page, context }, use) => {
    // Check if we already have auth cookies from global setup
    const cookies = await context.cookies();
    const hasToken = cookies.some((c) => c.name === 'token' || c.name.includes('token'));

    if (!hasToken) {
      // Fallback: perform manual login
      await login(page);
    }

    // Navigate to dashboard root if not already there.
    // Trailing slash is required: the router basepath is "/dash", and bare
    // "/dash" (no slash) does not resolve the index route — it renders blank.
    const currentUrl = page.url();
    if (!currentUrl.includes('/dash') || currentUrl.includes('/login')) {
      await page.goto('/dash/');
      await page.waitForLoadState('networkidle');
    }

    await use(page);
  },

  login: async ({}, use) => {
    await use(login);
  },
});

export { expect } from '@playwright/test';
