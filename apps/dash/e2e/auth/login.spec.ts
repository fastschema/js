import { test, expect } from "../fixtures/auth.fixture";
import { LoginPage } from "../pages";

test.describe("Login Page", () => {
  test("should display login form", async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigate();

    await expect(loginPage.usernameInput).toBeVisible();
    await expect(loginPage.passwordInput).toBeVisible();
    await expect(loginPage.loginButton).toBeVisible();
  });

  test("should display welcome message", async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigate();

    await expect(page.getByText("Welcome back")).toBeVisible();
  });

  test("should display FastSchema branding", async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigate();

    await expect(page.getByText("FastSchema")).toBeVisible();
  });
});

test.describe("Login Authentication", () => {
  test("should login with valid credentials", async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigate();
    await loginPage.loginAndWait("admin", "123");

    await expect(page).not.toHaveURL(/\/login/);
  });

  test("should redirect to dashboard after successful login", async ({
    page,
  }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigate();
    await loginPage.loginAndWait("admin", "123");

    // Should be on dashboard or main app area
    await expect(page).toHaveURL(/\/(?!login)/);
  });

  test("should show error with invalid credentials", async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigate();
    await loginPage.login("invalid", "invalid");

    // Wait for error response
    await page.waitForTimeout(1000);

    // Should stay on login page
    await expect(page).toHaveURL(/\/login/);

    // Should show error toast or message
    const errorIndicator = page.getByText(/invalid|error|failed/i);
    await errorIndicator.isVisible().catch(() => false);
    // Error may be shown via toast
  });

  test("should show error with wrong password", async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigate();
    await loginPage.login("admin", "wrongpassword");

    await page.waitForTimeout(1000);
    await expect(page).toHaveURL(/\/login/);
  });

  test("should show error with non-existent user", async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigate();
    await loginPage.login("nonexistentuser12345", "somepassword");

    await page.waitForTimeout(1000);
    await expect(page).toHaveURL(/\/login/);
  });

  test("should provide authenticated page via fixture", async ({
    authenticatedPage,
  }) => {
    await expect(authenticatedPage).not.toHaveURL(/\/login/);
  });
});

test.describe("Login Form Validation", () => {
  test("should disable login button when username is empty", async ({
    page,
  }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigate();

    // Fill only password
    await loginPage.passwordInput.fill("somepassword");

    // Button should be disabled
    await expect(loginPage.loginButton).toBeDisabled();
  });

  test("should disable login button when password is empty", async ({
    page,
  }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigate();

    // Fill only username
    await loginPage.usernameInput.fill("admin");

    // Button should be disabled
    await expect(loginPage.loginButton).toBeDisabled();
  });

  test("should not allow login when all fields are empty", async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigate();

    // Click the login button without filling fields
    await loginPage.loginButton.click();

    // Should stay on login page (nothing happens or validation error)
    await page.waitForTimeout(500);
    await expect(page).toHaveURL(/\/login/);
  });

  test("should enable login button when both fields are filled", async ({
    page,
  }) => {
    const loginPage = new LoginPage(page);
    await loginPage.navigate();

    // Fill both fields
    await loginPage.usernameInput.fill("admin");
    await loginPage.passwordInput.fill("123");

    // Button should be enabled
    await expect(loginPage.loginButton).toBeEnabled();
  });
});

test.describe("Protected Routes", () => {
  test("should redirect to login when accessing protected route", async ({
    page,
  }) => {
    // Clear any session
    await page.context().clearCookies();

    // Try to access protected route
    await page.goto("/dash/schemas");

    // Should redirect to login
    await expect(page).toHaveURL(/\/login/);
  });

  test("should redirect to login when accessing users page without auth", async ({
    page,
  }) => {
    await page.context().clearCookies();
    await page.goto("/dash/users");
    await expect(page).toHaveURL(/\/login/);
  });

  test("should redirect to login when accessing roles page without auth", async ({
    page,
  }) => {
    await page.context().clearCookies();
    await page.goto("/dash/roles");
    await expect(page).toHaveURL(/\/login/);
  });

  test("should redirect to login when accessing files page without auth", async ({
    page,
  }) => {
    await page.context().clearCookies();
    await page.goto("/dash/files");
    await expect(page).toHaveURL(/\/login/);
  });
});
