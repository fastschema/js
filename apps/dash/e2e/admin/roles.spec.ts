import { request as playwrightRequest } from '@playwright/test';

import { test, expect } from '../fixtures/auth.fixture';
import { RolesPage } from '../pages';

// These tests share the mutable roles table (create/edit/list/purge), so they
// must run in a single worker. Without this, a parallel worker's purge can
// delete another test's freshly created role mid-run.
test.describe.configure({ mode: 'serial' });

const apiBase = process.env.VITE_BASE_API_URL ?? 'http://localhost:8000';

// Role names created by these tests. The roles list sorts newest-first with a
// page size of 10, so leftover test roles from prior runs push the seed "Admin"
// row off page 1 and break every test that asserts on it. Purge stale test
// roles via the API so each run starts from the clean seed (Admin/User/Guest).
async function purgeTestRoles(): Promise<void> {
  const ctx = await playwrightRequest.newContext();
  try {
    const loginRes = await ctx.post(`${apiBase}/api/auth/local/login`, {
      data: { login: 'admin', password: '123' },
    });
    const token = (await loginRes.json())?.data?.token;
    if (!token) return;
    const headers = { Authorization: `Bearer ${token}` };
    const listRes = await ctx.get(`${apiBase}/api/content/role?limit=500&page=1`, {
      headers,
    });
    const items = (await listRes.json())?.data?.items ?? [];
    for (const role of items) {
      if (/^testrole_|^QA Test Role/.test(role.name)) {
        await ctx.delete(`${apiBase}/api/content/role/${role.id}`, { headers });
      }
    }
  } finally {
    await ctx.dispose();
  }
}

test.describe('Role Management', () => {
  test.beforeAll(purgeTestRoles);
  test.afterAll(purgeTestRoles);

  test.beforeEach(async ({ authenticatedPage }) => {
    const rolesPage = new RolesPage(authenticatedPage);
    await rolesPage.navigate();
    await rolesPage.waitForLoad();
  });

  test('should list roles', async ({ authenticatedPage }) => {
    const rolesPage = new RolesPage(authenticatedPage);

    // Table should be visible
    await expect(rolesPage.roleList).toBeVisible();

    // Should have admin role
    await rolesPage.expectRoleInList('admin');
  });

  test('should display role properties in list', async ({ authenticatedPage }) => {
    // Check for expected columns (uses data-slot="table-header-cell" div)
    const idHeader = authenticatedPage.locator('[data-slot="table-header-cell"]').filter({ hasText: /^id$/i });
    const nameHeader = authenticatedPage.locator('[data-slot="table-header-cell"]').filter({ hasText: /^name$/i });
    const permissionsHeader = authenticatedPage.locator('[data-slot="table-header-cell"]').filter({ hasText: /permissions/i });

    await expect(idHeader).toBeVisible();
    await expect(nameHeader).toBeVisible();
    await expect(permissionsHeader).toBeVisible();
  });

  test('should navigate to create role page', async ({ authenticatedPage }) => {
    const rolesPage = new RolesPage(authenticatedPage);

    await rolesPage.goToCreate();

    await expect(authenticatedPage).toHaveURL(/\/roles\/create/);
    await expect(rolesPage.nameInput).toBeVisible();
    await expect(rolesPage.descriptionInput).toBeVisible();
  });

  test('should create a new role', async ({ authenticatedPage }) => {
    const rolesPage = new RolesPage(authenticatedPage);
    const timestamp = Date.now();
    const testRole = {
      name: `testrole_${timestamp}`,
      description: 'A test role for e2e testing',
    };

    await rolesPage.goToCreate();
    await rolesPage.createRole(testRole);

    // Should redirect to edit page after creation
    await authenticatedPage.waitForURL(/\/roles\/edit/, { timeout: 5000 });

    // Navigate back to list and verify role exists
    await rolesPage.navigate();
    await rolesPage.waitForLoad();
    await rolesPage.expectRoleInList(testRole.name);
  });

  test('should edit existing role', async ({ authenticatedPage }) => {
    const rolesPage = new RolesPage(authenticatedPage);

    // Click on Admin role to edit
    await rolesPage.clickRole('Admin');

    await expect(authenticatedPage).toHaveURL(/\/roles\/edit/);

    // Form should be populated (case-sensitive)
    await expect(rolesPage.nameInput).toHaveValue('Admin');
  });

  test('should show root privileges toggle', async ({ authenticatedPage }) => {
    const rolesPage = new RolesPage(authenticatedPage);

    await rolesPage.goToCreate();

    // Root privileges toggle should be visible
    await expect(rolesPage.rootSwitch).toBeVisible();
  });

  test('should display admin role in the list', async ({ authenticatedPage }) => {
    const rolesPage = new RolesPage(authenticatedPage);

    // Admin row should be visible
    const adminRow = authenticatedPage.locator('[data-slot="table-row"]').filter({ hasText: 'Admin' });
    await expect(adminRow).toBeVisible();

    // Admin row should have some visual indicator (SVG icon in one of the columns)
    const icons = adminRow.locator('svg');
    const iconCount = await icons.count();
    expect(iconCount).toBeGreaterThan(0);
  });

  test('should display permissions section', async ({ authenticatedPage }) => {
    const rolesPage = new RolesPage(authenticatedPage);

    await rolesPage.goToCreate();

    // Permissions section should be visible
    const permissionsSection = authenticatedPage.getByRole('heading', { name: /permissions/i });
    await expect(permissionsSection).toBeVisible();
  });

  test('should show permission count badge', async ({ authenticatedPage }) => {
    const rolesPage = new RolesPage(authenticatedPage);

    // Check Admin role row for permission count
    const adminRow = authenticatedPage.locator('[data-slot="table-row"]').filter({ hasText: 'Admin' });
    const badge = adminRow.locator('[data-slot="badge"], .badge');

    // Admin should have permissions badge visible
    await expect(badge.first()).toBeVisible();
  });

  test('should show users count for role', async ({ authenticatedPage }) => {
    // Check for users column (uses data-slot header)
    const usersHeader = authenticatedPage.locator('[data-slot="table-header-cell"]').filter({ hasText: /users/i });
    await expect(usersHeader).toBeVisible();
  });
});

test.describe('Role Permissions', () => {
  test('should display permissions panel in create mode', async ({ authenticatedPage }) => {
    const rolesPage = new RolesPage(authenticatedPage);
    await rolesPage.navigate();
    await rolesPage.waitForLoad();

    // Navigate to create new role
    await rolesPage.goToCreate();

    // Permissions panel should be visible with "0 Assigned" badge
    const permissionsPanel = authenticatedPage.getByText(/\d+\s*Assigned/i);
    await expect(permissionsPanel).toBeVisible();
  });

  test('should show assigned badge text in create mode', async ({ authenticatedPage }) => {
    const rolesPage = new RolesPage(authenticatedPage);
    await rolesPage.navigate();
    await rolesPage.waitForLoad();

    await rolesPage.goToCreate();

    // Should show "0 Assigned" initially
    const assignedBadge = authenticatedPage.getByText('0 Assigned');
    await expect(assignedBadge).toBeVisible();
  });

  test('should show assigned permissions count', async ({ authenticatedPage }) => {
    const rolesPage = new RolesPage(authenticatedPage);
    await rolesPage.navigate();
    await rolesPage.waitForLoad();

    // Click on admin to see permissions
    await rolesPage.clickRole('admin');
    await authenticatedPage.waitForURL(/\/roles\/edit/);

    // Should show "X Assigned" badge
    const assignedBadge = authenticatedPage.getByText(/\d+\s*Assigned/i);
    await expect(assignedBadge).toBeVisible();
  });
});
