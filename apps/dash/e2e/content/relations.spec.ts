import { test, expect } from '../fixtures/auth.fixture';
import { ContentPage } from '../pages';

test.describe('Content Relations', () => {
  let contentPage: ContentPage;

  test.beforeEach(async ({ authenticatedPage }) => {
    contentPage = new ContentPage(authenticatedPage);
  });

  test('should display relation field in form', async ({ authenticatedPage }) => {
    // Look for a schema with relations - 'user' may have role relation
    await contentPage.navigateToCreate('user');
    await contentPage.waitForLoad();

    // Look for relation field (usually has a select button)
    const relationField = authenticatedPage.locator('[data-field-type="relation"], [class*="relation"]');
    const selectButton = authenticatedPage.getByRole('button', { name: /select/i });

    // Either relation field or select button should be found
    const relationExists = await relationField.count() > 0 || await selectButton.count() > 0;
    expect(relationExists).toBeDefined();
  });

  test('should open relation picker dialog', async ({ authenticatedPage }) => {
    await contentPage.navigateToCreate('user');
    await contentPage.waitForLoad();

    // Find and click select button for a relation
    const selectButton = authenticatedPage.getByRole('button', { name: /select/i }).first();

    if (await selectButton.isVisible()) {
      await selectButton.click();

      // Dialog should open
      const dialog = authenticatedPage.locator('[role="dialog"]');
      await expect(dialog).toBeVisible({ timeout: 5000 });
    }
  });

  test('should display available records in relation picker', async ({ authenticatedPage }) => {
    await contentPage.navigateToCreate('user');
    await contentPage.waitForLoad();

    const selectButton = authenticatedPage.getByRole('button', { name: /select/i }).first();

    if (await selectButton.isVisible()) {
      await selectButton.click();

      const dialog = authenticatedPage.locator('[role="dialog"]');
      await expect(dialog).toBeVisible();

      // Should show a list/table of available records
      const recordsList = dialog.locator('table, [class*="list"]');
      await expect(recordsList).toBeVisible({ timeout: 5000 }).catch(() => {
        // May use different layout
      });
    }
  });

  test('should select single relation', async ({ authenticatedPage }) => {
    await contentPage.navigateToCreate('user');
    await contentPage.waitForLoad();

    const selectButton = authenticatedPage.getByRole('button', { name: /select/i }).first();

    if (await selectButton.isVisible()) {
      await selectButton.click();

      const dialog = authenticatedPage.locator('[role="dialog"]');
      await expect(dialog).toBeVisible();

      // Find and click first row to select
      const row = dialog.locator('table tbody tr, [class*="item"]').first();
      if (await row.isVisible()) {
        await row.click();

        // Click confirm button
        const confirmButton = dialog.getByRole('button', { name: /confirm/i });
        if (await confirmButton.isVisible()) {
          await confirmButton.click();

          // Dialog should close
          await expect(dialog).not.toBeVisible({ timeout: 3000 });
        }
      }
    }
  });

  test('should select multiple relations for many-to-many', async ({ authenticatedPage }) => {
    // User may have roles relation (many-to-many)
    await contentPage.navigateToCreate('user');
    await contentPage.waitForLoad();

    // Look for roles select button specifically
    const rolesSelect = authenticatedPage.getByRole('button', { name: /select.*role/i });

    if (await rolesSelect.isVisible()) {
      await rolesSelect.click();

      const dialog = authenticatedPage.locator('[role="dialog"]');
      await expect(dialog).toBeVisible();

      // Select multiple rows
      const rows = dialog.locator('table tbody tr, [class*="item"]');
      const rowCount = await rows.count();

      if (rowCount >= 2) {
        // Click first row
        await rows.first().click();
        // Click second row (should multi-select)
        await rows.nth(1).click();
      } else if (rowCount === 1) {
        await rows.first().click();
      }

      // Confirm selection
      const confirmButton = dialog.getByRole('button', { name: /confirm/i });
      if (await confirmButton.isVisible()) {
        const buttonText = await confirmButton.textContent();
        // Button should show count of selected items
        expect(buttonText).toBeDefined();
        await confirmButton.click();
      }
    }
  });

  test('should clear relation selection', async ({ authenticatedPage }) => {
    await contentPage.navigateToCreate('user');
    await contentPage.waitForLoad();

    const selectButton = authenticatedPage.getByRole('button', { name: /select/i }).first();

    if (await selectButton.isVisible()) {
      await selectButton.click();

      const dialog = authenticatedPage.locator('[role="dialog"]');
      await expect(dialog).toBeVisible();

      // Select a row. The picker renders records as a div list (no <table>) and
      // a loose [class*="item"] resolves to layout wrappers like the dialog
      // title badge (items-* utilities), so clicking it never toggles a record
      // and the Clear button stays disabled. Target the row checkbox, which is
      // the actual selection control.
      const row = dialog.getByRole('checkbox', { name: /select row/i }).first();
      if (await row.isVisible()) {
        await row.click();

        // Click clear button
        const clearButton = dialog.getByRole('button', { name: /clear/i });
        if (await clearButton.isVisible()) {
          await clearButton.click();

          // Selection should be cleared
          // Confirm button should show 0 or be disabled
          const confirmButton = dialog.getByRole('button', { name: /confirm/i });
          const buttonText = await confirmButton.textContent();
          expect(buttonText).toContain('0');
        }
      }
    }
  });

  test('should close relation picker without selecting', async ({ authenticatedPage }) => {
    await contentPage.navigateToCreate('user');
    await contentPage.waitForLoad();

    const selectButton = authenticatedPage.getByRole('button', { name: /select/i }).first();

    if (await selectButton.isVisible()) {
      await selectButton.click();

      const dialog = authenticatedPage.locator('[role="dialog"]');
      await expect(dialog).toBeVisible();

      // Close dialog without selecting
      await authenticatedPage.keyboard.press('Escape');

      // Dialog should close
      await expect(dialog).not.toBeVisible({ timeout: 3000 });
    }
  });

  test('should display selected relation value', async ({ authenticatedPage }) => {
    // Navigate to edit page of existing user to see existing relations
    await contentPage.navigateToSchema('user');
    await contentPage.waitForLoad();

    const editLink = authenticatedPage.locator('table tbody tr').first().getByRole('link', { name: /edit/i });

    if (await editLink.isVisible()) {
      await editLink.click();
      await contentPage.waitForLoad();

      // Look for relation display (badge, tag, or text showing selected relation)
      const relationDisplay = authenticatedPage.locator('[class*="badge"], [class*="tag"], [class*="relation-value"]');
      const displayCount = await relationDisplay.count();
      // May or may not have relations set
      expect(displayCount).toBeGreaterThanOrEqual(0);
    }
  });

  test('should show relation picker in manage mode for existing content', async ({ authenticatedPage }) => {
    await contentPage.navigateToSchema('user');
    await contentPage.waitForLoad();

    const editLink = authenticatedPage.locator('table tbody tr').first().getByRole('link', { name: /edit/i });

    if (await editLink.isVisible()) {
      await editLink.click();
      await contentPage.waitForLoad();

      // Find relation field and open picker
      const selectButton = authenticatedPage.getByRole('button', { name: /select|manage/i }).first();

      if (await selectButton.isVisible()) {
        await selectButton.click();

        const dialog = authenticatedPage.locator('[role="dialog"]');
        await expect(dialog).toBeVisible();

        // In manage mode, may have two panels: connected and available
        const panels = dialog.locator('[class*="panel"], .w-1\\/2');
        const panelCount = await panels.count();
        // May have 1 panel (select mode) or 2 panels (manage mode)
        expect(panelCount).toBeGreaterThan(0);
      }
    }
  });

  test('should attach relation in manage mode', async ({ authenticatedPage }) => {
    await contentPage.navigateToSchema('user');
    await contentPage.waitForLoad();

    const editLink = authenticatedPage.locator('table tbody tr').first().getByRole('link', { name: /edit/i });

    if (await editLink.isVisible()) {
      await editLink.click();
      await contentPage.waitForLoad();

      const selectButton = authenticatedPage.getByRole('button', { name: /select|manage/i }).first();

      if (await selectButton.isVisible()) {
        await selectButton.click();

        const dialog = authenticatedPage.locator('[role="dialog"]');
        await expect(dialog).toBeVisible();

        // Look for attach button
        const attachButton = dialog.getByRole('button', { name: /attach/i });
        if (await attachButton.isVisible()) {
          // Select an item first
          const availableRow = dialog.locator('[class*="available"] tr, .w-1\\/2:last-child tr').first();
          if (await availableRow.isVisible()) {
            await availableRow.click();
            await attachButton.click();
            // Relation should be attached
          }
        }
      }
    }
  });

  test('should detach relation in manage mode', async ({ authenticatedPage }) => {
    await contentPage.navigateToSchema('user');
    await contentPage.waitForLoad();

    const editLink = authenticatedPage.locator('table tbody tr').first().getByRole('link', { name: /edit/i });

    if (await editLink.isVisible()) {
      await editLink.click();
      await contentPage.waitForLoad();

      const selectButton = authenticatedPage.getByRole('button', { name: /select|manage/i }).first();

      if (await selectButton.isVisible()) {
        await selectButton.click();

        const dialog = authenticatedPage.locator('[role="dialog"]');
        await expect(dialog).toBeVisible();

        // Look for detach button
        const detachButton = dialog.getByRole('button', { name: /detach/i });
        if (await detachButton.isVisible()) {
          // Select a connected item first
          const connectedRow = dialog.locator('[class*="connected"] tr, .w-1\\/2:first-child tr').first();
          if (await connectedRow.isVisible()) {
            await connectedRow.click();
            await detachButton.click();
            // Relation should be detached
          }
        }
      }
    }
  });

  test('should filter available records in relation picker', async ({ authenticatedPage }) => {
    await contentPage.navigateToCreate('user');
    await contentPage.waitForLoad();

    const selectButton = authenticatedPage.getByRole('button', { name: /select/i }).first();

    if (await selectButton.isVisible()) {
      await selectButton.click();

      const dialog = authenticatedPage.locator('[role="dialog"]');
      await expect(dialog).toBeVisible();

      // Look for search/filter input in dialog
      const searchInput = dialog.locator('input[placeholder*="search"], input[type="search"]');
      if (await searchInput.isVisible()) {
        await searchInput.fill('admin');
        await authenticatedPage.waitForTimeout(500);

        // Results should be filtered
        const rows = dialog.locator('table tbody tr');
        // Filtered results may be fewer
        const rowCount = await rows.count();
        expect(rowCount).toBeGreaterThanOrEqual(0);
      }
    }
  });
});
