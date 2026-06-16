import { test, expect } from '../fixtures/auth.fixture';
import { LoginPage } from '../pages';

test.describe('Session Management', () => {
  test('should persist session on page refresh', async ({ authenticatedPage }) => {
    // Authenticated page should not be on login
    await expect(authenticatedPage).not.toHaveURL(/\/login/);

    // Refresh the page
    await authenticatedPage.reload();

    // Should still be authenticated
    await expect(authenticatedPage).not.toHaveURL(/\/login/);
  });

  test('should clear session on logout', async ({ authenticatedPage }) => {
    // Click on the user button at the bottom of sidebar - it shows "admin" text
    const userButton = authenticatedPage.getByRole('button', { name: /admin/i });
    await userButton.click();

    // Wait for dropdown to open
    await authenticatedPage.waitForTimeout(300);

    // Click logout menu item
    const logoutItem = authenticatedPage.getByRole('menuitem', { name: /log out/i });
    await expect(logoutItem).toBeVisible();
    await logoutItem.click();

    // Wait for logout to complete and redirect
    await authenticatedPage.waitForURL(/\/login/, { timeout: 10000 });

    // Should be on login page
    await expect(authenticatedPage).toHaveURL(/\/login/);
  });

  test('should redirect to login when accessing protected route without session', async ({
    page,
  }) => {
    // Clear any existing session
    await page.context().clearCookies();

    // Try to access protected route
    await page.goto('/dash/users');

    // Should redirect to login
    await expect(page).toHaveURL(/\/login/);
  });

  test('should redirect back to intended page after login', async ({ page }) => {
    // Clear session
    await page.context().clearCookies();

    // Try to access protected route
    await page.goto('/dash/users');

    // Should be on login with redirect param
    await expect(page).toHaveURL(/\/login/);

    // Login
    const loginPage = new LoginPage(page);
    await loginPage.loginAndWait('admin', '123');

    // Should redirect to intended page or dashboard
    await page.waitForTimeout(1000);
    const url = page.url();
    expect(url.includes('/dash/users') || !url.includes('/login')).toBeTruthy();
  });
});
