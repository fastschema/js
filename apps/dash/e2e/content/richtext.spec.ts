import { test, expect } from '../fixtures/auth.fixture';
import { ContentPage } from '../pages';

import type { Locator, Page } from '@playwright/test';

// `description` of the `product` schema from the test data uses the editor.
test.describe('Rich Text Editor', () => {
  let page: Page;
  let editor: Locator;

  const pick = async (menu: string, item: string) => {
    await page.getByRole('button', { name: menu, exact: true }).click();
    await page.getByRole('menuitem', { name: item }).click();
  };

  test.beforeEach(async ({ authenticatedPage }) => {
    page = authenticatedPage;
    await new ContentPage(page).navigateToCreate('product');
    editor = page.locator('.ProseMirror');
    await editor.click();
  });

  test('should display rich text editor', async () => {
    await expect(editor).toBeVisible();
    await expect(editor).toHaveAttribute('contenteditable', 'true');
  });

  test('should type text in editor', async () => {
    await page.keyboard.type('Hello, this is a test paragraph.');
    await expect(editor.locator('p')).toHaveText(
      'Hello, this is a test paragraph.',
    );
  });

  for (const [name, key, tag] of [
    ['bold', 'b', 'strong'],
    ['italic', 'i', 'em'],
    ['underline', 'u', 'u'],
  ]) {
    test(`should apply ${name} formatting`, async () => {
      await page.keyboard.type(`${name} text`);
      await page.keyboard.press('ControlOrMeta+a');
      await page.keyboard.press(`ControlOrMeta+${key}`);
      await expect(editor.locator(tag)).toHaveText(`${name} text`);
    });
  }

  test('should have formatting toolbar', async () => {
    await page.keyboard.type('From the toolbar');
    await page.keyboard.press('ControlOrMeta+a');
    await pick('Text formatting', 'Bold');
    await expect(editor.locator('strong')).toHaveText('From the toolbar');
  });

  test('should insert heading', async () => {
    await page.keyboard.type('A title');
    await pick('Text styles', 'Heading 2');
    await expect(editor.locator('h2')).toHaveText('A title');
  });

  test('should insert bullet list', async () => {
    await page.keyboard.type('One');
    await pick('Lists', 'Bullet list');
    await expect(editor.locator('ul li')).toHaveText('One');
  });

  test('should insert ordered list', async () => {
    await page.keyboard.type('One');
    await pick('Lists', 'Numbered list');
    await expect(editor.locator('ol li')).toHaveText('One');
  });

  test('should insert link', async () => {
    await page.keyboard.type('Click here');
    await page.keyboard.press('ControlOrMeta+a');
    await page.getByRole('button', { name: 'Insert link' }).click();
    await page.getByPlaceholder('Enter URL').fill('https://example.com');
    await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click();
    await expect(editor.locator('a')).toHaveAttribute(
      'href',
      'https://example.com',
    );
    await expect(editor.locator('a')).toHaveText('Click here');
  });

  test('should insert image', async () => {
    // Served by the test, so that it does not depend on another host.
    const url = 'https://images.example.com/pixel.png';
    await page.route(url, (route) =>
      route.fulfill({
        contentType: 'image/svg+xml',
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>',
      }),
    );
    await pick('Image', 'Add image from link');
    await page.getByLabel('Image URL').fill(url);
    await page.getByLabel('Image URL').press('Enter');
    await expect(editor.locator(`img[src="${url}"]`)).toBeVisible();
  });

  test('should preserve content on blur', async () => {
    await page.keyboard.type('This content should persist');
    await page.locator('input[name="name"], [id="name"]').first().click();
    await expect(editor).not.toBeFocused();
    await expect(editor).toHaveText('This content should persist');
  });

  test('should undo changes with Ctrl+Z', async () => {
    await page.keyboard.type('Typed text');
    await page.keyboard.press('ControlOrMeta+z');
    await expect(editor).toHaveText('');
  });

  test('should redo changes with Ctrl+Y', async () => {
    await page.keyboard.type('Typed text');
    await page.keyboard.press('ControlOrMeta+z');
    await expect(editor).toHaveText('');
    await page.keyboard.press('ControlOrMeta+y');
    await expect(editor).toHaveText('Typed text');
  });

  test('should handle paste from clipboard', async () => {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.evaluate(() => navigator.clipboard.writeText('Pasted content'));
    await page.keyboard.press('ControlOrMeta+v');
    await expect(editor).toHaveText('Pasted content');
  });
});
