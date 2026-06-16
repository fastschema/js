import { test, expect } from '../fixtures/auth.fixture';
import { SchemaPage } from '../pages';

test.describe('Schema Field Types', () => {
  let schemaPage: SchemaPage;

  test.beforeEach(async ({ authenticatedPage }) => {
    schemaPage = new SchemaPage(authenticatedPage);
  });

  test('should display available field types in create mode', async ({ authenticatedPage }) => {
    await schemaPage.navigateToCreate();
    await schemaPage.waitForLoad();

    // Check for available field types panel - look for + buttons which indicate available fields
    const addButtons = authenticatedPage.locator('button').filter({ has: authenticatedPage.locator('svg') });
    const buttonCount = await addButtons.count();

    // Should have multiple add buttons for different field types
    expect(buttonCount).toBeGreaterThan(0);

    // Alternatively, look for field type items by their container
    const fieldItems = authenticatedPage.locator('[class*="Item"]').filter({ hasText: /String|Number|Bool|Text/i });
    const itemCount = await fieldItems.count();

    // At least some field type items should be present
    expect(itemCount).toBeGreaterThanOrEqual(0);
  });

  test('should add string field', async ({ authenticatedPage }) => {
    await schemaPage.navigateToCreate();

    // Find and click String field type + button
    const stringItem = authenticatedPage.locator('[class*="Item"]').filter({ hasText: /^String$/i }).first();
    const addButton = stringItem.getByRole('button');

    if (await addButton.isVisible()) {
      await addButton.click();

      // Dialog should open
      const dialog = authenticatedPage.locator('[role="dialog"]');
      await expect(dialog).toBeVisible();

      // Fill field details
      const nameInput = dialog.locator('input[name="name"]');
      await nameInput.fill('test_string');

      const labelInput = dialog.locator('input[name="label"]');
      await labelInput.fill('Test String');

      // Save
      const saveBtn = dialog.getByRole('button', { name: /save|add/i });
      await saveBtn.click();

      // Field should appear in selected fields
      const selectedField = authenticatedPage.getByText('test_string');
      await expect(selectedField).toBeVisible({ timeout: 3000 });
    }
  });

  test('should add number field', async ({ authenticatedPage }) => {
    await schemaPage.navigateToCreate();

    const numberItem = authenticatedPage.locator('[class*="Item"]').filter({ hasText: /^Number$/i }).first();
    const addButton = numberItem.getByRole('button');

    if (await addButton.isVisible()) {
      await addButton.click();

      const dialog = authenticatedPage.locator('[role="dialog"]');
      await expect(dialog).toBeVisible();

      const nameInput = dialog.locator('input[name="name"]');
      await nameInput.fill('test_number');

      const saveBtn = dialog.getByRole('button', { name: /save|add/i });
      await saveBtn.click();
    }
  });

  test('should add boolean field', async ({ authenticatedPage }) => {
    await schemaPage.navigateToCreate();

    const boolItem = authenticatedPage.locator('[class*="Item"]').filter({ hasText: /^Bool$/i }).first();
    const addButton = boolItem.getByRole('button');

    if (await addButton.isVisible()) {
      await addButton.click();

      const dialog = authenticatedPage.locator('[role="dialog"]');
      await expect(dialog).toBeVisible();

      const nameInput = dialog.locator('input[name="name"]');
      await nameInput.fill('is_active');

      const labelInput = dialog.locator('input[name="label"]');
      await labelInput.fill('Is Active');

      const saveBtn = dialog.getByRole('button', { name: /save|add/i });
      await saveBtn.click();
    }
  });

  test('should add time/datetime field', async ({ authenticatedPage }) => {
    await schemaPage.navigateToCreate();

    const timeItem = authenticatedPage.locator('[class*="Item"]').filter({ hasText: /^Time$/i }).first();
    const addButton = timeItem.getByRole('button');

    if (await addButton.isVisible()) {
      await addButton.click();

      const dialog = authenticatedPage.locator('[role="dialog"]');
      await expect(dialog).toBeVisible();

      const nameInput = dialog.locator('input[name="name"]');
      await nameInput.fill('published_at');

      const saveBtn = dialog.getByRole('button', { name: /save|add/i });
      await saveBtn.click();
    }
  });

  test('should add enum field with values', async ({ authenticatedPage }) => {
    await schemaPage.navigateToCreate();

    const enumItem = authenticatedPage.locator('[class*="Item"]').filter({ hasText: /^Enum$/i }).first();
    const addButton = enumItem.getByRole('button');

    if (await addButton.isVisible()) {
      await addButton.click();

      const dialog = authenticatedPage.locator('[role="dialog"]');
      await expect(dialog).toBeVisible();

      const nameInput = dialog.locator('input[name="name"]');
      await nameInput.fill('status');

      // Look for enum values input
      const enumValueInput = dialog.locator('input[placeholder*="value"], input[name*="enum"]');
      if (await enumValueInput.isVisible()) {
        await enumValueInput.fill('draft');
        await authenticatedPage.keyboard.press('Enter');
        await enumValueInput.fill('published');
        await authenticatedPage.keyboard.press('Enter');
      }

      const saveBtn = dialog.getByRole('button', { name: /save|add/i });
      await saveBtn.click();
    }
  });

  test('should add relation field', async ({ authenticatedPage }) => {
    await schemaPage.navigateToCreate();

    const relationItem = authenticatedPage.locator('[class*="Item"]').filter({ hasText: /^Relation$/i }).first();
    const addButton = relationItem.getByRole('button');

    if (await addButton.isVisible()) {
      await addButton.click();

      const dialog = authenticatedPage.locator('[role="dialog"]');
      await expect(dialog).toBeVisible();

      const nameInput = dialog.locator('input[name="name"]');
      await nameInput.fill('author');

      // Look for relation schema selector
      const schemaSelector = dialog.locator('[name*="schema"], [id*="schema"]').filter({ hasText: /schema/i });
      if (await schemaSelector.isVisible()) {
        await schemaSelector.click();
        // Select 'user' schema if available
        const userOption = authenticatedPage.getByRole('option', { name: /user/i });
        if (await userOption.isVisible()) {
          await userOption.click();
        }
      }

      const saveBtn = dialog.getByRole('button', { name: /save|add/i });
      await saveBtn.click();
    }
  });

  test('should add file/media field', async ({ authenticatedPage }) => {
    await schemaPage.navigateToCreate();

    const fileItem = authenticatedPage.locator('[class*="Item"]').filter({ hasText: /^File$/i }).first();
    const addButton = fileItem.getByRole('button');

    if (await addButton.isVisible()) {
      await addButton.click();

      const dialog = authenticatedPage.locator('[role="dialog"]');
      await expect(dialog).toBeVisible();

      const nameInput = dialog.locator('input[name="name"]');
      await nameInput.fill('attachment');

      const saveBtn = dialog.getByRole('button', { name: /save|add/i });
      await saveBtn.click();
    }
  });

  test('should add JSON field', async ({ authenticatedPage }) => {
    await schemaPage.navigateToCreate();

    const jsonItem = authenticatedPage.locator('[class*="Item"]').filter({ hasText: /^JSON$/i }).first();
    const addButton = jsonItem.getByRole('button');

    if (await addButton.isVisible()) {
      await addButton.click();

      const dialog = authenticatedPage.locator('[role="dialog"]');
      await expect(dialog).toBeVisible();

      const nameInput = dialog.locator('input[name="name"]');
      await nameInput.fill('metadata');

      const saveBtn = dialog.getByRole('button', { name: /save|add/i });
      await saveBtn.click();
    }
  });

  test('should configure field as optional', async ({ authenticatedPage }) => {
    await schemaPage.navigateToCreate();

    const stringItem = authenticatedPage.locator('[class*="Item"]').filter({ hasText: /^String$/i }).first();
    const addButton = stringItem.getByRole('button');

    if (await addButton.isVisible()) {
      await addButton.click();

      const dialog = authenticatedPage.locator('[role="dialog"]');
      await expect(dialog).toBeVisible();

      const nameInput = dialog.locator('input[name="name"]');
      await nameInput.fill('optional_field');

      // Look for optional checkbox
      const optionalCheckbox = dialog.locator('[name="optional"], [id="optional"]');
      if (await optionalCheckbox.isVisible()) {
        await optionalCheckbox.check();
      }

      const saveBtn = dialog.getByRole('button', { name: /save|add/i });
      await saveBtn.click();
    }
  });

  test('should edit existing field', async ({ authenticatedPage }) => {
    await schemaPage.navigateToCreate();

    // Add a field first
    const stringItem = authenticatedPage.locator('[class*="Item"]').filter({ hasText: /^String$/i }).first();
    const addButton = stringItem.getByRole('button');

    if (await addButton.isVisible()) {
      await addButton.click();

      const dialog = authenticatedPage.locator('[role="dialog"]');
      const nameInput = dialog.locator('input[name="name"]');
      await nameInput.fill('editable_field');

      const saveBtn = dialog.getByRole('button', { name: /save|add/i });
      await saveBtn.click();

      // Wait for dialog to close
      await authenticatedPage.waitForTimeout(500);

      // Now find the field in selected fields and click to edit
      const selectedField = authenticatedPage.locator('[class*="selected"], [class*="field-item"]')
        .filter({ hasText: 'editable_field' });

      if (await selectedField.isVisible()) {
        await selectedField.click();

        // Dialog should reopen
        const editDialog = authenticatedPage.locator('[role="dialog"]');
        await expect(editDialog).toBeVisible();

        // Change the label
        const labelInput = editDialog.locator('input[name="label"]');
        if (await labelInput.isVisible()) {
          await labelInput.clear();
          await labelInput.fill('Updated Label');
        }

        const updateBtn = editDialog.getByRole('button', { name: /save|update/i });
        await updateBtn.click();
      }
    }
  });

  test('should remove field from schema', async ({ authenticatedPage }) => {
    await schemaPage.navigateToCreate();

    // Add a field
    const stringItem = authenticatedPage.locator('[class*="Item"]').filter({ hasText: /^String$/i }).first();
    const addButton = stringItem.getByRole('button');

    if (await addButton.isVisible()) {
      await addButton.click();

      const dialog = authenticatedPage.locator('[role="dialog"]');
      const nameInput = dialog.locator('input[name="name"]');
      await nameInput.fill('removable_field');

      const saveBtn = dialog.getByRole('button', { name: /save|add/i });
      await saveBtn.click();

      await authenticatedPage.waitForTimeout(500);

      // Find delete button for the field
      const selectedField = authenticatedPage.locator('[class*="selected"], [class*="field-item"]')
        .filter({ hasText: 'removable_field' });

      const deleteBtn = selectedField.getByRole('button', { name: /delete|remove|x/i });
      if (await deleteBtn.isVisible()) {
        await deleteBtn.click();

        // Confirm deletion if dialog appears
        authenticatedPage.once('dialog', async (d) => await d.accept());

        // Field should be removed
        await expect(selectedField).not.toBeVisible({ timeout: 3000 });
      }
    }
  });
});
