import { test, expect } from '../fixtures/auth.fixture';
import { SchemaPage, LoginPage } from '../pages';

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

      await page.keyboard.press('Enter');
      // Enter submits the empty form, which stays on the page.
      await expect(page).toHaveURL(/\/login/);
    });

    test('escape key closes menus and dialogs', async ({
      authenticatedPage: page,
    }) => {
      await page.goto('/dash/content/product');
      const main = page.getByRole('main');
      await main.getByRole('button', { name: 'View' }).click();
      await expect(page.getByRole('menu')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('menu')).toBeHidden();

      await main.getByRole('button', { name: 'Filter', exact: true }).click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toBeHidden();
    });

    test('tab navigation reaches the page content', async ({
      authenticatedPage: page,
    }) => {
      await new SchemaPage(page).navigate();
      const create = page.getByRole('link', { name: 'Create', exact: true });
      await create.waitFor();
      const isFocused = () =>
        create.evaluate((el) => el === document.activeElement);
      for (let i = 0; i < 40 && !(await isFocused()); i++) {
        await page.keyboard.press('Tab');
      }
      await expect(create).toBeFocused();
    });
  });

  test.describe('Focus Management', () => {
    test('modal traps focus when open', async ({ authenticatedPage: page }) => {
      await page.goto('/dash/content/product');
      await page
        .getByRole('main')
        .getByRole('button', { name: 'Filter', exact: true })
        .click();
      const dialog = page.getByRole('dialog');
      await dialog.waitFor();
      for (let i = 0; i < 12; i++) {
        await page.keyboard.press('Tab');
        await expect(dialog.locator(':focus')).toHaveCount(1);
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

    test('buttons have accessible names', async ({ authenticatedPage: page }) => {
      await page.goto('/dash/schemas/edit?schema=product');
      await page.getByRole('button', { name: /^Settings of field/ }).first().waitFor();
      const unnamed = await page
        .getByRole('main')
        .getByRole('button', { name: /^$/ })
        .count();
      expect(unnamed).toBe(0);
    });
  });

  test.describe('Visual Indicators', () => {
    test('focus is visible on interactive elements', async ({
      authenticatedPage: page,
    }) => {
      await new SchemaPage(page).navigate();
      const create = page.getByRole('link', { name: 'Create', exact: true });
      await create.waitFor();
      const shadow = () => create.evaluate((el) => getComputedStyle(el).boxShadow);
      const before = await shadow();
      // Focus from the keyboard, because the ring is for :focus-visible only.
      await page.keyboard.press('Tab');
      await create.focus();
      await expect.poll(shadow).not.toBe(before);
    });

    test('error states are visually indicated', async ({ page }) => {
      const loginPage = new LoginPage(page);
      await loginPage.navigate();
      await loginPage.login('invalid', 'invalid');
      await expect(page.getByText('Invalid login or password')).toBeVisible();
    });
  });
});
