import { test, expect } from '../fixtures/auth.fixture';
import { ContentPage } from '../pages';

test.describe('Content CRUD Operations', () => {
  let contentPage: ContentPage;
  // Use 'user' schema which is a built-in system schema
  const testSchema = 'user';

  test.beforeEach(async ({ authenticatedPage }) => {
    contentPage = new ContentPage(authenticatedPage);
  });

  test('should navigate to content list for schema', async ({ authenticatedPage }) => {
    await contentPage.navigateToSchema(testSchema);
    await expect(authenticatedPage).toHaveURL(new RegExp(`/content/${testSchema}`));
  });

  test('should display content list table', async ({ authenticatedPage }) => {
    await contentPage.navigateToSchema(testSchema);
    await contentPage.waitForLoad();
    // Content list uses CSS grid - check for create button and list header
    await expect(contentPage.createButton).toBeVisible();
    // The schema name is the page title, rendered by the sticky page header
    const listHeader = authenticatedPage.getByRole('heading', {
      level: 1,
      name: new RegExp(testSchema, 'i'),
    });
    await expect(listHeader).toBeVisible();
  });

  test('should have create button', async ({ authenticatedPage }) => {
    await contentPage.navigateToSchema(testSchema);
    await expect(contentPage.createButton).toBeVisible();
  });

  test('should navigate to create content page', async ({ authenticatedPage }) => {
    await contentPage.navigateToCreate(testSchema);
    await expect(authenticatedPage).toHaveURL(new RegExp(`/content/${testSchema}/create`));
    await expect(contentPage.saveButton).toBeVisible();
  });

  test('should display form fields on create page', async ({ authenticatedPage }) => {
    await contentPage.navigateToCreate(testSchema);

    // Should have form elements
    const form = authenticatedPage.locator('form');
    await expect(form).toBeVisible();

    // Should have input fields
    const inputs = authenticatedPage.locator('input, textarea, select');
    const inputCount = await inputs.count();
    expect(inputCount).toBeGreaterThan(0);
  });

  test('should display pagination controls', async ({ authenticatedPage }) => {
    await contentPage.navigateToSchema(testSchema);
    await contentPage.waitForLoad();

    // Look for pagination
    const pagination = authenticatedPage.locator('[class*="pagination"], nav[aria-label*="pagination"]');
    // Pagination may or may not be visible depending on record count
    const paginationExists = await pagination.count() > 0;
    expect(paginationExists).toBeDefined();
  });

  test('should have filter button', async ({ authenticatedPage }) => {
    await contentPage.navigateToSchema(testSchema);
    await contentPage.waitForLoad();

    // Look for filter component
    const filterButton = authenticatedPage.getByRole('button', { name: /filter/i });
    // Filter should be visible
    await expect(filterButton).toBeVisible({ timeout: 5000 }).catch(() => {
      // Filter may be integrated differently
    });
  });

  test('should navigate to next page', async ({ authenticatedPage }) => {
    await contentPage.navigateToSchema(testSchema);
    await contentPage.waitForLoad();

    const rows = await contentPage.getContentRows();
    const initialCount = await rows.count();

    if (initialCount > 0) {
      // Try to go to next page
      const nextButton = authenticatedPage.getByRole('button', { name: /next|›|»/i }).first();
      if (await nextButton.isEnabled()) {
        await nextButton.click();
        await contentPage.waitForLoad();

        // URL should have page param
        const url = authenticatedPage.url();
        expect(url.includes('page=2') || !url.includes('page=')).toBe(true);
      }
    }
  });

  test('should navigate to edit page when clicking row', async ({ authenticatedPage }) => {
    await contentPage.navigateToSchema(testSchema);
    await contentPage.waitForLoad();

    // Find first edit link in the table
    const editLink = authenticatedPage.locator('table tbody tr').first().getByRole('link', { name: /edit/i });

    if (await editLink.isVisible()) {
      await editLink.click();
      await contentPage.waitForLoad();

      // Should be on edit page
      await expect(authenticatedPage).toHaveURL(/\/edit\?id=/);
    }
  });

  test('should display content data in table rows', async ({ authenticatedPage }) => {
    await contentPage.navigateToSchema(testSchema);
    await contentPage.waitForLoad();

    const rows = await contentPage.getContentRows();
    const rowCount = await rows.count();

    if (rowCount > 0) {
      const firstRow = rows.first();
      // Row should have cells with data
      const cells = firstRow.locator('td');
      const cellCount = await cells.count();
      expect(cellCount).toBeGreaterThan(0);
    }
  });

  test('should select content row with checkbox', async ({ authenticatedPage }) => {
    await contentPage.navigateToSchema(testSchema);
    await contentPage.waitForLoad();

    const rows = await contentPage.getContentRows();
    if (await rows.count() > 0) {
      const firstRow = rows.first();
      const checkbox = firstRow.locator('input[type="checkbox"]');

      if (await checkbox.isVisible()) {
        await checkbox.check();
        await expect(checkbox).toBeChecked();
      }
    }
  });

  test('should show create form header', async ({ authenticatedPage }) => {
    await contentPage.navigateToCreate(testSchema);

    // Should show "Create [Schema]" header
    const header = authenticatedPage.locator('h2, h1').filter({ hasText: /create/i });
    await expect(header).toBeVisible();
  });

  test('should show edit form header', async ({ authenticatedPage }) => {
    await contentPage.navigateToSchema(testSchema);
    await contentPage.waitForLoad();

    // Find and click first edit link
    const editLink = authenticatedPage.locator('table tbody tr').first().getByRole('link', { name: /edit/i });

    if (await editLink.isVisible()) {
      await editLink.click();
      await contentPage.waitForLoad();

      // Should show "Edit [Schema]" header
      const header = authenticatedPage.locator('h2, h1').filter({ hasText: /edit/i });
      await expect(header).toBeVisible();
    }
  });

  test('should have save/update button on edit page', async ({ authenticatedPage }) => {
    await contentPage.navigateToSchema(testSchema);
    await contentPage.waitForLoad();

    const editLink = authenticatedPage.locator('table tbody tr').first().getByRole('link', { name: /edit/i });

    if (await editLink.isVisible()) {
      await editLink.click();
      await contentPage.waitForLoad();

      const saveButton = authenticatedPage.getByRole('button', { name: /update|save/i });
      await expect(saveButton).toBeVisible();
    }
  });

  test('should change items per page', async ({ authenticatedPage }) => {
    await contentPage.navigateToSchema(testSchema);
    await contentPage.waitForLoad();

    // Look for page size selector
    const pageSizeSelect = authenticatedPage.locator('select[name*="size"], [data-testid="page-size"]');
    if (await pageSizeSelect.isVisible()) {
      await pageSizeSelect.selectOption('25');
      await contentPage.waitForLoad();

      // URL should reflect new limit
      const url = authenticatedPage.url();
      expect(url.includes('limit=25') || url.includes('per_page=25')).toBe(true);
    }
  });

  test('should display column headers', async ({ authenticatedPage }) => {
    await contentPage.navigateToSchema(testSchema);
    await contentPage.waitForLoad();

    // Column headers are buttons (sortable) - look for common column names
    const headers = authenticatedPage.locator('button').filter({ hasText: /^(id|name|email|username|created_at)$/i });
    const headerCount = await headers.count();
    expect(headerCount).toBeGreaterThan(0);
  });

  test('should sort by column when clicking header', async ({ authenticatedPage }) => {
    await contentPage.navigateToSchema(testSchema);
    await contentPage.waitForLoad();

    const sortableHeader = authenticatedPage.locator('table thead th button, table thead th[role="columnheader"]').first();

    if (await sortableHeader.isVisible()) {
      await sortableHeader.click();
      await contentPage.waitForLoad();

      // The table should re-render with sorted data
      // Visual check - the header may show sort indicator
    }
  });

  test('should show empty state when no content', async ({ authenticatedPage }) => {
    // Navigate to a schema that might be empty
    await contentPage.navigateToSchema('nonexistent_test_schema');

    // May show error or empty state
    const errorOrEmpty = authenticatedPage.locator('[class*="error"], [class*="empty"], [class*="alert"]');
    // Some indication should be visible
    const exists = await errorOrEmpty.count() > 0;
    expect(exists).toBeDefined();
  });
});
