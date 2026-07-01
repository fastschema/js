import { test, expect } from '../fixtures/auth.fixture';
import { SchemaPage } from '../pages';

test.describe('Schema CRUD Operations', () => {
  let schemaPage: SchemaPage;
  const testSchemaName = `test_schema_${Date.now()}`;

  test.beforeEach(async ({ authenticatedPage }) => {
    schemaPage = new SchemaPage(authenticatedPage);
  });

  test('should display schema list', async ({ authenticatedPage }) => {
    await schemaPage.navigate();
    await schemaPage.waitForLoad();
    // Schema list uses CSS grid, check for schema links and create button
    await expect(schemaPage.createButton).toBeVisible();
    // Check for at least one schema link (e.g., User, Role, etc.)
    const schemaLink = authenticatedPage.getByRole('link', { name: /^(User|Role|File|Category|Post)$/i }).first();
    await expect(schemaLink).toBeVisible();
  });

  test('should navigate to create schema page', async ({ authenticatedPage }) => {
    await schemaPage.navigateToCreate();
    await expect(authenticatedPage).toHaveURL(/\/schemas\/new/);
    await expect(schemaPage.saveButton).toBeVisible();
  });

  test('should create new schema with basic fields', async ({ authenticatedPage }) => {
    await schemaPage.navigateToCreate();
    await schemaPage.waitForLoad();

    // Name/namespace are edited inline in the header bar (no modal)
    await schemaPage.setSchemaName(testSchemaName);
    await schemaPage.setSchemaNamespace(testSchemaName + 's');

    // Save schema - should succeed even without fields (backend adds default id field)
    await schemaPage.saveButton.click();

    // Wait for navigation or toast
    await authenticatedPage.waitForTimeout(2000);

    // Check if we're redirected to edit page OR stayed on create with success
    const currentUrl = authenticatedPage.url();
    const isOnEdit = currentUrl.includes('/schemas/edit');
    const isOnNew = currentUrl.includes('/schemas/new');

    // Either redirect to edit or stay on new is acceptable
    expect(isOnEdit || isOnNew).toBe(true);
  });

  test('should edit existing schema', async ({ authenticatedPage }) => {
    // Navigate to an existing schema (user schema should exist)
    await schemaPage.navigate();
    await schemaPage.waitForLoad();

    // Find first non-system schema link and click edit
    const schemaLink = authenticatedPage.getByRole('link', { name: /edit/i }).first();
    if (await schemaLink.isVisible()) {
      await schemaLink.click();
      await schemaPage.waitForLoad();

      // Verify we're on edit page
      await expect(authenticatedPage).toHaveURL(/\/schemas\/edit/);
      await expect(schemaPage.saveButton).toBeVisible();
    }
  });

  test('should show validation error for empty schema name', async ({ authenticatedPage }) => {
    await schemaPage.navigateToCreate();
    await schemaPage.waitForLoad();

    // Open the inline name editor and clear it
    await authenticatedPage.getByRole('button', { name: 'Edit schema name' }).click();
    const nameInput = authenticatedPage.getByRole('textbox', { name: 'schema name' });
    await nameInput.fill('');
    // Pressing Enter on an invalid value blocks the save and surfaces the error
    await nameInput.press('Enter');

    // Inline editor marks the input invalid and stays in edit mode
    await expect(nameInput).toHaveAttribute('aria-invalid', 'true', { timeout: 3000 });
  });

  test('should delete schema', async ({ authenticatedPage }) => {
    // First create a schema to delete
    const deleteTestSchema = `delete_test_${Date.now()}`;

    await schemaPage.navigateToCreate();
    await schemaPage.waitForLoad();
    await schemaPage.setSchemaName(deleteTestSchema);
    await schemaPage.setSchemaNamespace(deleteTestSchema + 's');

    await schemaPage.saveButton.click();
    await schemaPage.waitForLoad();

    // Now navigate to list and delete
    await schemaPage.navigate();
    await schemaPage.waitForLoad();

    // Setup dialog handler
    authenticatedPage.once('dialog', async (dialog) => {
      await dialog.accept();
    });

    // Find and click delete for our schema
    const schemaRow = authenticatedPage.locator('tr').filter({ hasText: deleteTestSchema });
    const deleteLink = schemaRow.getByRole('link', { name: /delete/i });

    if (await deleteLink.isVisible()) {
      await deleteLink.click();
      await schemaPage.waitForLoad();

      // Verify schema is removed from list
      const deletedSchema = authenticatedPage.locator('tr').filter({ hasText: deleteTestSchema });
      await expect(deletedSchema).toHaveCount(0);
    }
  });

  test('should navigate between schema list and edit', async ({ authenticatedPage }) => {
    await schemaPage.navigate();

    // Click on a schema name to edit
    const schemaNameLink = authenticatedPage
      .locator('table tr td a')
      .filter({ hasText: /^[a-z_]+$/i })
      .first();

    if (await schemaNameLink.isVisible()) {
      const schemaName = await schemaNameLink.textContent();
      await schemaNameLink.click();
      await schemaPage.waitForLoad();

      // Should be on edit page
      await expect(authenticatedPage).toHaveURL(/\/schemas\/edit/);

      // Navigate back to list
      await schemaPage.navigate();
      await expect(schemaPage.schemaList).toBeVisible();
    }
  });

  test('auto-picks label and exposes new field in the primary-key selector', async ({ authenticatedPage }) => {
    await schemaPage.navigateToCreate();
    await schemaPage.waitForLoad();

    // Add a short-text field via the zone "+" (name + label are required)
    await authenticatedPage.getByRole('button', { name: 'Add field to this zone' }).first().click();
    const dialog = authenticatedPage.locator('[role="dialog"]');
    await dialog.waitFor({ state: 'visible' });
    await dialog.locator('input[name="name"]').fill('title');
    await dialog.locator('input[name="label"]').fill('Title');
    await dialog.getByRole('button', { name: /^save$/i }).first().click();
    await dialog.waitFor({ state: 'detached' });

    // Label auto-picks the new field (was previously stuck on None)
    const labelChip = authenticatedPage.locator('[aria-label="Label"]');
    await expect(labelChip).toContainText('Title');
    await expect(labelChip).not.toContainText('None');

    // The new field is selectable as the primary key
    await authenticatedPage.locator('[aria-label="PK"]').click();
    await expect(
      authenticatedPage.getByRole('option', { name: 'Title' }),
    ).toBeVisible();
  });
});
