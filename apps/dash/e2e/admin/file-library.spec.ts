import { test, expect } from '@playwright/test';

import {
  createAdminApi,
  signedInContext,
  uniqueName,
  type AdminApi,
} from '../fixtures/api';

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

test.describe('File library', () => {
  let admin: AdminApi;
  test.beforeAll(async () => {
    admin = await createAdminApi();
  });
  test.afterAll(() => admin.dispose());

  test('a deleted file is no longer served', async ({ browser }) => {
    const name = `${uniqueName('gone')}.png`;
    const context = await signedInContext(browser, 'admin', '123');
    const page = await context.newPage();
    await page.goto('/dash/files');
    await page.locator('input[type="file"]').setInputFiles({
      name,
      mimeType: 'image/png',
      buffer: PNG,
    });
    await page.getByLabel('Search files').fill(name);
    const tile = page.getByRole('button', { name });
    await expect(tile).toBeVisible();
    // An upload of one file selects it.
    if ((await tile.getAttribute('aria-pressed')) !== 'true') {
      await tile.click();
    }
    const url = await page
      .getByRole('link', { name: 'Open' })
      .getAttribute('href');
    expect((await admin.api.get(url!)).status()).toBe(200);

    await page.getByRole('button', { name: 'Delete 1 File' }).click();
    await page
      .getByRole('alertdialog')
      .getByRole('button', { name: 'Delete' })
      .click();
    await expect(page.getByText('Successfully deleted 1 file(s)')).toBeVisible();
    expect((await admin.api.get(url!)).status()).toBe(404);
    await context.close();
  });

  test('an editor without access to users can edit a record with a file', async ({
    browser,
  }) => {
    const name = uniqueName('editor');
    const role = await admin.createRole(
      name,
      [
        'api.config',
        'api.content.post.*',
        'api.content.category.*',
        'api.content.tag.*',
        'api.content.file.*',
        'api.file.*',
      ].map((resource) => ({ resource, value: 'allow' })),
    );
    await admin.createUser(name, [role.id]);
    const { items } = await admin.call<{ items: { id: string }[] }>(
      'GET',
      '/content/post?limit=1&select=id',
    );
    const context = await signedInContext(browser, name);
    const page = await context.newPage();

    await page.goto(`/dash/content/post/edit?id=${items[0].id}`);
    const title = page.locator('input[name="title"]');
    await expect(title).toBeVisible();
    await expect(page.getByText('Loading...')).toHaveCount(0);
    await title.fill(name);
    await page.getByRole('button', { name: 'Update' }).click();
    await expect
      .poll(async () => {
        const post = await admin.call<{ title: string }>(
          'GET',
          `/content/post/${items[0].id}?select=id,title`,
        );
        return post.title;
      })
      .toBe(name);

    await page.goto('/dash/files');
    await expect(page.locator('[data-file-id]').first()).toBeVisible();
    await context.close();
  });
});
