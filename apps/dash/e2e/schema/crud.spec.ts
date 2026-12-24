import { test, expect } from '../fixtures/auth.fixture';
import { createAdminApi } from '../fixtures/api';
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

    for (const [type, name] of [
      ['Short text', 'title'],
      ['Int', 'stock'],
    ]) {
      await authenticatedPage
        .getByRole('button', { name: type, exact: true })
        .first()
        .click();
      await authenticatedPage.getByLabel('Field name').fill(name);
      await authenticatedPage.getByLabel('Field name').press('Enter');
    }
    await schemaPage.saveButton.click();
    await expect(authenticatedPage).toHaveURL(/\/schemas\/edit/);

    const admin = await createAdminApi();
    await admin.call('DELETE', `/schema/${testSchemaName}`);
    await admin.dispose();
  });

  test('should edit existing schema', async ({ authenticatedPage }) => {
    await schemaPage.navigate();
    await authenticatedPage
      .getByRole('link', { name: 'Edit', exact: true })
      .first()
      .click();
    await expect(authenticatedPage).toHaveURL(/\/schemas\/edit/);
    await expect(schemaPage.saveButton).toBeVisible();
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

  test('should navigate between schema list and edit', async ({ authenticatedPage }) => {
    await schemaPage.navigate();
    await authenticatedPage
      .getByRole('main')
      .getByRole('link', { name: 'Product', exact: true })
      .click();
    await expect(authenticatedPage).toHaveURL(/\/schemas\/edit\?schema=product/);

    await authenticatedPage
      .getByRole('navigation', { name: 'breadcrumb' })
      .getByRole('link', { name: 'Schemas' })
      .click();
    await expect(schemaPage.createButton).toBeVisible();
  });

  test('auto-picks label and exposes new field in the primary-key selector', async ({ authenticatedPage }) => {
    await schemaPage.navigateToCreate();
    await schemaPage.waitForLoad();

    await authenticatedPage
      .getByRole('button', { name: 'Short text' })
      .first()
      .click();
    await authenticatedPage.getByLabel('Field name').fill('title');
    await authenticatedPage.getByLabel('Field name').press('Enter');

    // Label auto-picks the newly added field
    const labelChip = authenticatedPage.getByRole('combobox', { name: 'Label' });
    await expect(labelChip).toContainText('Title');

    // The new field is selectable as the primary key
    await authenticatedPage.getByRole('combobox', { name: 'Primary key' }).click();
    await expect(
      authenticatedPage.getByRole('option', { name: 'Title' }),
    ).toBeVisible();
  });
});
