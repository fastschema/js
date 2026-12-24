import { expect, test } from '../fixtures/auth.fixture';
import { createAdminApi } from '../fixtures/api';

import type { Page } from '@playwright/test';

/** Adds up the scripts that the page loads, before compression. */
function countScripts(page: Page) {
  const sizes: Promise<number>[] = [];
  page.on('response', (response) => {
    if (response.request().resourceType() === 'script') {
      sizes.push(response.body().then((body) => body.length));
    }
  });
  return async () =>
    (await Promise.all(sizes)).reduce((sum, size) => sum + size, 0) / 1000;
}

test('the login page does not load the form fields', async ({ page }) => {
  const kilobytes = countScripts(page);
  await page.goto('/dash/login', { waitUntil: 'networkidle' });
  await expect(
    page.getByRole('button', { name: /sign in|log ?in/i }).first(),
  ).toBeVisible();
  expect(await kilobytes()).toBeLessThan(1000);
});

test('a rich text field keeps its height while the editor loads', async ({
  authenticatedPage: page,
}) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route(/assets\/fseditor-.*\.js/, async (route) => {
    await held;
    await route.continue();
  });
  await page.goto('/dash/content/product/create');
  const placeholder = page
    .getByRole('main')
    .locator('[data-slot="skeleton"]')
    .first();
  await expect(placeholder).toBeVisible();
  const before = await placeholder.boundingBox();
  release();
  const editor = page.locator('.minimal-tiptap-editor').first().locator('..');
  await expect(editor).toBeVisible();
  const after = await editor.boundingBox();
  expect(Math.abs(after!.height - before!.height)).toBeLessThanOrEqual(2);
  expect(after!.y).toBe(before!.y);
});

test('the colour picker opens without a jump and sets the colour', async ({
  authenticatedPage: page,
}) => {
  const admin = await createAdminApi();
  const name = `paint${Date.now()}`;
  await admin.call('POST', '/schema', {
    name,
    namespace: `${name}s`,
    label_field: 'title',
    fields: [
      { name: 'title', label: 'Title', type: 'string' },
      { name: 'shade', label: 'Shade', type: 'string', optional: true },
    ],
    settings: {
      form: {
        active_view: 'default',
        views: {
          default: {
            main: [
              { field: 'title' },
              { field: 'shade', renderer: 'color_picker' },
            ],
          },
        },
      },
    },
  });
  try {
    await page.goto(`/dash/content/${name}/create`);
    const input = page.locator('#shade');
    const before = await input.inputValue();

    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route(/assets\/.*\.js/, async (route) => {
      await held;
      await route.continue();
    });
    await page.getByRole('button', { name: 'Pick a color for Shade' }).click();
    const popover = page.locator('[data-slot="popover-content"]');
    await expect(popover.locator('[data-slot="skeleton"]')).toBeVisible();
    await page.waitForTimeout(400);
    const waiting = await popover.boundingBox();
    release();
    const picker = popover.locator('.chrome-picker');
    await expect(picker).toBeVisible();
    const ready = await popover.boundingBox();
    expect(Math.abs(ready!.height - waiting!.height)).toBeLessThanOrEqual(2);

    await picker.locator('.saturation-black').click();
    await expect(input).not.toHaveValue(before);
  } finally {
    await admin.call('DELETE', `/schema/${name}`);
    await admin.dispose();
  }
});
