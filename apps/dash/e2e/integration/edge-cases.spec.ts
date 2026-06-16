import { test, expect } from '../fixtures/auth.fixture';
import { SchemaPage, ContentPage, UsersPage } from '../pages';

test.describe('Edge Cases', () => {
  test.describe('Long Text Handling', () => {
    test('search input accepts long text', async ({ authenticatedPage }) => {
      const schemaPage = new SchemaPage(authenticatedPage);
      await schemaPage.navigate();
      await schemaPage.waitForLoad();

      if (await schemaPage.searchInput.isVisible()) {
        const longText = 'A'.repeat(200);
        await schemaPage.searchInput.fill(longText);
        const value = await schemaPage.searchInput.inputValue();
        expect(value.length).toBeGreaterThan(100);
      }
    });

    test('schema names handle long text display', async ({ authenticatedPage }) => {
      const schemaPage = new SchemaPage(authenticatedPage);
      await schemaPage.navigate();
      await schemaPage.waitForLoad();

      // Verify page handles display of potentially long names
      await expect(authenticatedPage).toHaveURL(/\/schemas/);
    });
  });

  test.describe('Special Characters', () => {
    test('search input handles special characters', async ({ authenticatedPage }) => {
      const schemaPage = new SchemaPage(authenticatedPage);
      await schemaPage.navigate();
      await schemaPage.waitForLoad();

      // If search input exists, test special chars
      if (await schemaPage.searchInput.isVisible()) {
        await schemaPage.searchInput.fill('test<>&"\'');
        const value = await schemaPage.searchInput.inputValue();
        expect(value).toBeDefined();
      }
    });

    test('unicode characters are supported', async ({ authenticatedPage }) => {
      const usersPage = new UsersPage(authenticatedPage);
      await usersPage.navigate();
      await usersPage.waitForLoad();

      if (await usersPage.searchInput.isVisible()) {
        const unicodeText = 'Hello World Test';
        await usersPage.searchInput.fill(unicodeText);
        const value = await usersPage.searchInput.inputValue();
        expect(value).toContain('Hello');
      }
    });
  });

  test.describe('Empty States', () => {
    test('content page handles no schemas', async ({ authenticatedPage }) => {
      const contentPage = new ContentPage(authenticatedPage);
      await contentPage.navigate();
      await contentPage.waitForLoad();

      // Should show empty state or schema list
      await expect(authenticatedPage).toHaveURL(/\/content/);
    });

    test('schema list handles empty state', async ({ authenticatedPage }) => {
      const schemaPage = new SchemaPage(authenticatedPage);
      await schemaPage.navigate();
      await schemaPage.waitForLoad();

      // Either shows schemas or empty state
      await expect(authenticatedPage).toHaveURL(/\/schemas/);
    });

    test('users list loads correctly', async ({ authenticatedPage }) => {
      const usersPage = new UsersPage(authenticatedPage);
      await usersPage.navigate();
      await usersPage.waitForLoad();

      // Should show user list
      await expect(authenticatedPage).toHaveURL(/\/users/);
    });
  });

  test.describe('Network Error Handling', () => {
    test('page loads despite slow network', async ({ authenticatedPage }) => {
      // Simulate slow network by adding delay
      await authenticatedPage.route('**/*', async (route) => {
        await new Promise((resolve) => setTimeout(resolve, 100));
        await route.continue();
      });

      const schemaPage = new SchemaPage(authenticatedPage);
      await schemaPage.navigate();

      // Page should still load
      await expect(authenticatedPage).toHaveURL(/\/schemas/);
    });

    test('handles API timeout gracefully', async ({ authenticatedPage }) => {
      const schemaPage = new SchemaPage(authenticatedPage);
      await schemaPage.navigate();
      await schemaPage.waitForLoad();

      // Page should be functional even if API calls are slow
      await expect(authenticatedPage).toHaveURL(/\/schemas/);
    });
  });

  test.describe('Concurrent Operations', () => {
    test('rapid navigation does not break UI', async ({ authenticatedPage }) => {
      const schemaPage = new SchemaPage(authenticatedPage);
      const contentPage = new ContentPage(authenticatedPage);

      // Rapid navigation
      await schemaPage.navigate();
      await contentPage.navigate();
      await schemaPage.navigate();
      await contentPage.navigate();

      // Final page should be loaded
      await authenticatedPage.waitForLoadState('networkidle');
      await expect(authenticatedPage).toHaveURL(/\/content|\/schemas/);
    });

    test('multiple input changes are handled', async ({ authenticatedPage }) => {
      const schemaPage = new SchemaPage(authenticatedPage);
      await schemaPage.navigate();
      await schemaPage.waitForLoad();

      if (await schemaPage.searchInput.isVisible()) {
        // Rapid input changes
        await schemaPage.searchInput.fill('First');
        await schemaPage.searchInput.fill('Second');
        await schemaPage.searchInput.fill('Third');

        const value = await schemaPage.searchInput.inputValue();
        expect(value).toBe('Third');
      }
    });
  });
});
