import { test, expect } from '../fixtures/auth.fixture';
import { UsersPage } from '../pages';

test.describe('User Management', () => {
  test.beforeEach(async ({ authenticatedPage }) => {
    const usersPage = new UsersPage(authenticatedPage);
    await usersPage.navigate();
    await usersPage.waitForLoad();
  });

  test('should list users', async ({ authenticatedPage }) => {
    const usersPage = new UsersPage(authenticatedPage);

    // Table should be visible
    await expect(usersPage.userList).toBeVisible();

    // Should have at least one user row
    const rows = await usersPage.getUserRows();
    const count = await rows.count();
    expect(count).toBeGreaterThan(0);
  });

  test('should navigate to create user page', async ({ authenticatedPage }) => {
    const usersPage = new UsersPage(authenticatedPage);

    await usersPage.goToCreate();

    await expect(authenticatedPage).toHaveURL(/\/users\/create/);
    await expect(usersPage.usernameInput).toBeVisible();
    await expect(usersPage.emailInput).toBeVisible();
    await expect(usersPage.passwordInput).toBeVisible();
  });

  test('should create a new user', async ({ authenticatedPage }) => {
    const usersPage = new UsersPage(authenticatedPage);
    const timestamp = Date.now();
    const testUser = {
      username: `testuser_${timestamp}`,
      email: `testuser_${timestamp}@test.com`,
      password: 'TestPassword123!',
    };

    await usersPage.goToCreate();
    await usersPage.createUser(testUser);

    // Should redirect to edit page after creation
    await authenticatedPage.waitForURL(/\/users\/edit/);

    // Navigate back to list and verify user exists
    await usersPage.navigate();
    await usersPage.waitForLoad();
    await usersPage.expectUserInList(testUser.username);
  });

  test('should edit existing user', async ({ authenticatedPage }) => {
    const usersPage = new UsersPage(authenticatedPage);

    // Click on the first user link in table to edit
    const firstUserLink = authenticatedPage.locator('[data-slot="table-row"]').first().getByRole('link').first();
    await firstUserLink.click();

    await expect(authenticatedPage).toHaveURL(/\/users\/edit/);

    // Form should be visible with username input populated
    await expect(usersPage.usernameInput).toBeVisible();
    const value = await usersPage.usernameInput.inputValue();
    expect(value.length).toBeGreaterThan(0);
  });

  test('should show validation errors for empty fields', async ({ authenticatedPage }) => {
    const usersPage = new UsersPage(authenticatedPage);

    await usersPage.goToCreate();

    // Try to submit without filling required fields
    await usersPage.submitButton.click();

    // Should show validation errors or stay on create page
    await authenticatedPage.waitForTimeout(500);
    await expect(authenticatedPage).toHaveURL(/\/users\/create/);
  });

  test('should show action menu for users', async ({ authenticatedPage }) => {
    const usersPage = new UsersPage(authenticatedPage);

    // Open menu for first user row
    const firstRow = authenticatedPage.locator('[data-slot="table-row"]').first();
    const menuButton = firstRow.getByRole('button', { name: /open menu/i });
    await menuButton.click();

    // Menu should be open
    const menuContent = authenticatedPage.locator('[role="menu"]');
    await expect(menuContent).toBeVisible();

    // Should have Edit option
    const editItem = authenticatedPage.getByRole('menuitem', { name: /edit/i });
    await expect(editItem).toBeVisible();

    // Close menu
    await authenticatedPage.keyboard.press('Escape');
  });

  test('should display user roles in list', async ({ authenticatedPage }) => {
    const usersPage = new UsersPage(authenticatedPage);

    // Check that roles column exists (uses data-slot="table-header-cell" div, not th)
    const rolesHeader = authenticatedPage.locator('[data-slot="table-header-cell"]').filter({ hasText: /roles/i });
    await expect(rolesHeader).toBeVisible();
  });

  test('should display table with data', async ({ authenticatedPage }) => {
    const usersPage = new UsersPage(authenticatedPage);

    // Table should be visible with data
    await expect(usersPage.userList).toBeVisible();

    // Should have at least one data row
    const rows = await usersPage.getUserRows();
    const count = await rows.count();
    expect(count).toBeGreaterThan(0);
  });

  test('should filter users with search', async ({ authenticatedPage }) => {
    const usersPage = new UsersPage(authenticatedPage);

    // If search is available
    if (await usersPage.searchInput.isVisible()) {
      await usersPage.searchInput.fill('admin');
      await authenticatedPage.waitForTimeout(500);

      // Admin should still be visible
      await usersPage.expectUserInList('admin');
    }
  });
});

test.describe('User Role Assignment', () => {
  test('should display roles picker in user edit form', async ({ authenticatedPage }) => {
    const usersPage = new UsersPage(authenticatedPage);
    await usersPage.navigate();
    await usersPage.waitForLoad();

    // Wait for table to load and click on first user link in username column
    const firstUserLink = authenticatedPage.locator('[data-slot="table-row"]').first().getByRole('link').first();
    await firstUserLink.click();

    // Wait for navigation to edit page
    await authenticatedPage.waitForURL(/\/users\/edit/);
    await usersPage.waitForLoad();

    // Should have Access & Roles section
    const rolesSection = authenticatedPage.getByText('Access & Roles');
    await expect(rolesSection).toBeVisible();
  });
});
