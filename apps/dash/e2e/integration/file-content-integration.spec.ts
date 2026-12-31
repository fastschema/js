import { test, expect } from '../fixtures/auth.fixture';
import { createAdminApi } from '../fixtures/api';
import { ContentPage, FilesPage } from '../pages';

test.describe('File Content Integration', () => {
  test('a file from the library can be used in a content field', async ({
    authenticatedPage: page,
  }) => {
    await new ContentPage(page).navigateToCreate('product');
    const name = `With image ${Date.now()}`;
    await page.getByRole('textbox', { name: /^Name/ }).fill(name);

    await page.getByRole('button', { name: 'Select File' }).click();
    const dialog = page.getByRole('dialog');
    // Other tests upload private files, whose tiles have more text than the name.
    const file = dialog
      .getByRole('button', { name: /\.png$/ })
      .filter({ hasNotText: 'Private file' })
      .first();
    const fileName = await file.innerText();
    await file.click();
    await dialog.getByRole('button', { name: 'Select 1 File' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('main').getByText(fileName)).toBeVisible();

    await page.getByRole('button', { name: 'Create', exact: true }).click();
    await expect(page).toHaveURL(/\/edit\?id=/);

    const id = new URL(page.url()).searchParams.get('id');
    const admin = await createAdminApi();
    const saved = await admin.call<{ image?: { name: string } }>(
      'GET',
      `/content/product/${id}?select=image`,
    );
    await admin.call('DELETE', `/content/product/${id}`);
    await admin.dispose();
    expect(saved.image?.name).toBe(fileName);
  });

  test('navigate between files and content', async ({
    authenticatedPage: page,
  }) => {
    const filesPage = new FilesPage(page);
    await filesPage.navigate();
    await expect(filesPage.files.first()).toBeVisible();

    const contentPage = new ContentPage(page);
    await contentPage.navigateToSchema('product');
    await expect(contentPage.rows.first()).toBeVisible();

    await page.goBack();
    await expect(filesPage.files.first()).toBeVisible();
  });
});
