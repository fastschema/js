import { test, expect } from '../fixtures/auth.fixture';
import { FilesPage } from '../pages';
import * as path from 'path';
import * as fs from 'fs';
import * as os from 'os';

test.describe('File Management', () => {
  let testFilePath: string;

  test.beforeAll(async () => {
    // Create a test file for upload tests
    const tmpDir = os.tmpdir();
    testFilePath = path.join(tmpDir, `test-file-${Date.now()}.txt`);
    fs.writeFileSync(testFilePath, 'Test file content for e2e testing');
  });

  test.afterAll(async () => {
    // Cleanup test file
    if (testFilePath && fs.existsSync(testFilePath)) {
      fs.unlinkSync(testFilePath);
    }
  });

  test.beforeEach(async ({ authenticatedPage }) => {
    const filesPage = new FilesPage(authenticatedPage);
    await filesPage.navigate();
    await filesPage.waitForLoad();
  });

  test('should display media library page', async ({ authenticatedPage }) => {
    // Check for media library heading
    const heading = authenticatedPage.getByText('Media Library');
    await expect(heading).toBeVisible();
  });

  test('should display file grid or list', async ({ authenticatedPage }) => {
    await expect(new FilesPage(authenticatedPage).files.first()).toBeVisible();
  });

  test('should display upload area', async ({ authenticatedPage }) => {
    // Upload area or dropzone should be visible
    const uploadArea = authenticatedPage.locator('input[type="file"]');
    await expect(uploadArea).toBeAttached();
  });

  test('should upload single file', async ({ authenticatedPage: page }) => {
    await new FilesPage(page).uploadFiles([testFilePath]);
    await expect(page.getByText(path.basename(testFilePath))).toBeVisible();
  });

  test('should upload multiple files', async ({ authenticatedPage: page }) => {
    const names = ['a', 'b'].map((n) => `multi-${n}-${Date.now()}.txt`);
    await page.locator('input[type="file"]').setInputFiles(
      names.map((name) => ({
        name,
        mimeType: 'text/plain',
        buffer: Buffer.from(name),
      })),
    );
    for (const name of names) await expect(page.getByText(name)).toBeVisible();
  });

  test('should filter files by search', async ({ authenticatedPage: page }) => {
    const filesPage = new FilesPage(page);
    await expect(filesPage.files.first()).toBeVisible();
    await filesPage.searchInput.fill('nonexistent_file_xyz');
    await expect(filesPage.files).toHaveCount(0);
    await filesPage.searchInput.fill('');
    await expect(filesPage.files.first()).toBeVisible();
  });

  test('should show file type filter', async ({ authenticatedPage: page }) => {
    const filesPage = new FilesPage(page);
    await expect(filesPage.files.first()).toBeVisible();
    await page.getByRole('radio', { name: 'Videos' }).click();
    await expect(page.getByRole('radio', { name: 'Videos' })).toBeChecked();
    await expect(filesPage.files).toHaveCount(0);
  });

  test('should toggle view mode between grid and list', async ({
    authenticatedPage: page,
  }) => {
    const file = new FilesPage(page).files.first();
    const gridWidth = (await file.boundingBox())!.width;
    await page
      .getByRole('main')
      .locator('button:has(svg.lucide-list)')
      .click();
    await expect
      .poll(async () => (await file.boundingBox())?.width ?? 0)
      .toBeGreaterThan(gridWidth);
  });

  test.describe('Selection', () => {
    let name: string;

    // A file of its own, because the delete test removes it.
    test.beforeEach(async ({ authenticatedPage: page }) => {
      name = `select-${Date.now()}-${test.info().workerIndex}.txt`;
      await page.locator('input[type="file"]').setInputFiles({
        name,
        mimeType: 'text/plain',
        buffer: Buffer.from(name),
      });
      await page.getByRole('main').getByText(name).first().click();
    });

    test('should display selected files count', async ({
      authenticatedPage: page,
    }) => {
      await expect(page.getByText('1 selected')).toBeVisible();
    });

    test('should show bulk delete button when files selected', async ({
      authenticatedPage: page,
    }) => {
      page.once('dialog', (dialog) => dialog.accept());
      await page.getByRole('button', { name: 'Delete 1 File' }).click();
      await expect(page.getByRole('main').getByText(name)).toHaveCount(0);
    });
  });
});

test.describe('File Navigation', () => {
  test('should display breadcrumb navigation', async ({ authenticatedPage }) => {
    await new FilesPage(authenticatedPage).navigate();
    await expect(
      authenticatedPage.getByRole('navigation', { name: 'breadcrumb' }),
    ).toContainText('Files');
  });

  test('should handle file sorting', async ({ authenticatedPage: page }) => {
    const filesPage = new FilesPage(page);
    await filesPage.navigate();
    await expect(filesPage.files.first()).toBeVisible();
    await page.getByRole('main').getByRole('combobox').click();
    const option = page.getByRole('option').nth(1);
    const label = await option.innerText();
    await option.click();
    await expect(page.getByRole('main').getByRole('combobox')).toHaveText(label);
    await expect(filesPage.files.first()).toBeVisible();
  });
});
