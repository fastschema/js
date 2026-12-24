import { test, expect } from '../fixtures/auth.fixture';
import { connectAdmin } from '../fixtures/test-data';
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
    const file = dialog.getByRole('img', { name: /\.png$/ }).first();
    const fileName = (await file.getAttribute('alt'))!;
    await file.click();
    await dialog.getByRole('button', { name: 'Select 1 File' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('main').getByText(fileName)).toBeVisible();

    await page.getByRole('button', { name: 'Create', exact: true }).click();
    await expect(page).toHaveURL(/\/edit\?id=/);

    const id = new URL(page.url()).searchParams.get('id');
    const admin = await connectAdmin();
    const saved = await admin.send('GET', `/content/product/${id}?select=image`);
    await admin.send('DELETE', `/content/product/${id}`);
    await admin.close();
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
