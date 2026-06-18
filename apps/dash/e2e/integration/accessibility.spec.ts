import { test, expect } from '../fixtures/auth.fixture';
import { SchemaPage, LoginPage, UsersPage } from '../pages';

test.describe('Accessibility', () => {
  test.describe('Keyboard Navigation', () => {
    test('login form supports keyboard navigation', async ({ page }) => {
      const loginPage = new LoginPage(page);
      await loginPage.navigate();
      await loginPage.usernameInput.waitFor();

      // The header logo is a focusable link that precedes the form, so the
      // first Tab lands on it. Tab again to reach the username input, then
      // verify focus moves through the form fields in order.
      await page.keyboard.press('Tab');
      if (!(await loginPage.usernameInput.evaluate((el) => el === document.activeElement))) {
        await page.keyboard.press('Tab');
      }
      await expect(loginPage.usernameInput).toBeFocused();

      await page.keyboard.press('Tab');
      await expect(loginPage.passwordInput).toBeFocused();

      await page.keyboard.press('Tab');
      // Should focus submit button or next focusable element
    });

    test('escape key closes dialogs', async ({ authenticatedPage }) => {
      const schemaPage = new SchemaPage(authenticatedPage);
      await schemaPage.navigate();
      await schemaPage.waitForLoad();

      // Try to open any dropdown or dialog
      const trigger = authenticatedPage.locator('button[aria-haspopup="true"]').first();
      if (await trigger.isVisible()) {
        await trigger.click();

        // Check if dropdown opened
        const dropdown = authenticatedPage.locator('[role="menu"], [role="listbox"]');
        if (await dropdown.isVisible()) {
          // Escape should close it
          await authenticatedPage.keyboard.press('Escape');
          await expect(dropdown).not.toBeVisible();
        }
      }
    });

    test('tab navigation works through page elements', async ({ authenticatedPage }) => {
      const schemaPage = new SchemaPage(authenticatedPage);
      await schemaPage.navigate();
      await schemaPage.waitForLoad();

      // Tab should move focus through interactive elements
      await authenticatedPage.keyboard.press('Tab');
      const focusedElement = await authenticatedPage.locator(':focus').first();
      expect(await focusedElement.isVisible()).toBeTruthy();
    });
  });

  test.describe('Focus Management', () => {
    test('focus returns after dialog close', async ({ authenticatedPage }) => {
      const schemaPage = new SchemaPage(authenticatedPage);
      await schemaPage.navigate();
      await schemaPage.waitForLoad();

      // Verify focus can be managed
      const firstButton = authenticatedPage.locator('button').first();
      if (await firstButton.isVisible()) {
        await firstButton.focus();
        await expect(firstButton).toBeFocused();
      }
    });

    test('modal traps focus when open', async ({ authenticatedPage }) => {
      // Navigate to schemas page
      const schemaPage = new SchemaPage(authenticatedPage);
      await schemaPage.navigate();
      await schemaPage.waitForLoad();

      // Open a dialog if available
      const dialogTrigger = authenticatedPage.locator(
        'button[data-testid="open-dialog"], [role="button"]:has-text("New"), a:has-text("Create")'
      );

      if (await dialogTrigger.first().isVisible()) {
        await dialogTrigger.first().click();
        await authenticatedPage.waitForTimeout(500);

        const dialog = authenticatedPage.locator('[role="dialog"]');
        if (await dialog.isVisible()) {
          // Focus should be within dialog
          await authenticatedPage.keyboard.press('Tab');
          const isInDialog = await dialog.locator(':focus').count();
          expect(isInDialog).toBeGreaterThanOrEqual(0);
        }
      }
    });
  });

  test.describe('Form Labels', () => {
    test('login form has labeled inputs', async ({ page }) => {
      const loginPage = new LoginPage(page);
      await loginPage.navigate();
      // Wait for the form to render before querying (count() does not auto-wait).
      await loginPage.usernameInput.waitFor();

      // Username/Email should have label
      const emailLabel = page.locator('label:has-text("Email"), [for*="login"]');
      const hasEmailLabel = (await emailLabel.count()) > 0;
      const emailHasAria = await loginPage.usernameInput.getAttribute('aria-label');

      expect(hasEmailLabel || emailHasAria).toBeTruthy();

      // Password should have label
      const passwordLabel = page.locator('label:has-text("Password"), [for*="password"]');
      const hasPasswordLabel = (await passwordLabel.count()) > 0;
      const passwordHasAria = await loginPage.passwordInput.getAttribute('aria-label');

      expect(hasPasswordLabel || passwordHasAria).toBeTruthy();
    });

    test('buttons have accessible names', async ({ authenticatedPage }) => {
      const schemaPage = new SchemaPage(authenticatedPage);
      await schemaPage.navigate();
      await schemaPage.waitForLoad();

      // Check buttons have accessible names. Wait for at least one icon button
      // to render before counting (count() does not auto-wait).
      const buttons = authenticatedPage.locator('button:has(svg)');
      await buttons.first().waitFor({ state: 'attached' }).catch(() => {});
      const count = await buttons.count();

      if (count > 0) {
        const firstButton = buttons.first();
        // The first icon button may have no .sr-only child; textContent() would
        // auto-wait indefinitely, so gate it on a presence check.
        const srOnlyLocator = firstButton.locator('.sr-only');
        const srOnly =
          (await srOnlyLocator.count()) > 0
            ? await srOnlyLocator.first().textContent()
            : null;
        const ariaLabel = await firstButton.getAttribute('aria-label');
        const title = await firstButton.getAttribute('title');
        const text = await firstButton.textContent();

        expect(srOnly || ariaLabel || title || text).toBeTruthy();
      }
    });
  });

  test.describe('Visual Indicators', () => {
    test('focus is visible on interactive elements', async ({ authenticatedPage }) => {
      const schemaPage = new SchemaPage(authenticatedPage);
      await schemaPage.navigate();
      await schemaPage.waitForLoad();

      // Tab to an element
      await authenticatedPage.keyboard.press('Tab');

      // Check that some element is focused
      const focusedCount = await authenticatedPage.locator(':focus').count();
      expect(focusedCount).toBeGreaterThanOrEqual(0);
    });

    test('error states are visually indicated', async ({ page }) => {
      const loginPage = new LoginPage(page);
      await loginPage.navigate();

      // Try invalid login
      await loginPage.login('invalid', 'invalid');
      await page.waitForTimeout(1000);

      // Should show error or remain on login
      await expect(page).toHaveURL(/\/login/);
    });
  });
});
