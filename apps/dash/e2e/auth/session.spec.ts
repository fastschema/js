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

  test.describe('Logout', () => {
    // A logout ends the session on the server. Use one of its own, because all
    // other tests share the session that global-setup stored.
    test.use({ storageState: { cookies: [], origins: [] } });

    test('should clear session on logout', async ({ page, login }) => {
      await login(page);

      await page.getByRole('button', { name: /admin/i }).click();
      await page.getByRole('menuitem', { name: /log out/i }).click();
      await expect(page).toHaveURL(/\/login/);

      // The session is gone, not only the page.
      await page.goto('/dash/users');
      await expect(page).toHaveURL(/\/login/);
    });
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

    await expect(page).toHaveURL(/\/dash\/users/);
  });
});
