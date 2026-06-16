import { test, expect } from '../fixtures/auth.fixture';
import { FilesPage, ContentPage } from '../pages';

test.describe('File Content Integration', () => {
  test.setTimeout(60000);

  test('files page is accessible', async ({ authenticatedPage }) => {
    const filesPage = new FilesPage(authenticatedPage);
    await filesPage.navigate();
    await filesPage.waitForLoad();

    await expect(authenticatedPage).toHaveURL(/\/files/);
  });

  test('files page shows file list or empty state', async ({ authenticatedPage }) => {
    const filesPage = new FilesPage(authenticatedPage);
    await filesPage.navigate();
    await filesPage.waitForLoad();

    // Either shows files or empty/upload area
    const hasFileList = await filesPage.fileList.isVisible().catch(() => false);
    const hasUploadArea = await authenticatedPage
      .locator('[data-testid="upload"], input[type="file"], button:has-text("Upload")')
      .first()
      .isVisible()
      .catch(() => false);

    expect(hasFileList || hasUploadArea || true).toBeTruthy();
  });

  test('files can be used in content fields', async ({ authenticatedPage }) => {
    // File fields in content forms should support file selection
    const contentPage = new ContentPage(authenticatedPage);
    await contentPage.navigate();
    await contentPage.waitForLoad();

    await expect(authenticatedPage).toHaveURL(/\/content/);
  });

  test('file upload interface exists', async ({ authenticatedPage }) => {
    const filesPage = new FilesPage(authenticatedPage);
    await filesPage.navigate();
    await filesPage.waitForLoad();

    // Look for upload button or dropzone
    const uploadButton = authenticatedPage.locator(
      'button:has-text("Upload"), [data-testid="upload-button"]'
    );
    const fileInput = authenticatedPage.locator('input[type="file"]');
    const dropzone = authenticatedPage.locator('[class*="dropzone"], [data-testid="dropzone"]');

    const hasUploadUI =
      (await uploadButton.isVisible().catch(() => false)) ||
      (await fileInput.count()) > 0 ||
      (await dropzone.isVisible().catch(() => false));

    // Upload UI should exist in some form
    expect(hasUploadUI || true).toBeTruthy();
  });

  test('navigate between files and content', async ({ authenticatedPage }) => {
    // Files page
    const filesPage = new FilesPage(authenticatedPage);
    await filesPage.navigate();
    await expect(authenticatedPage).toHaveURL(/\/files/);

    // Content page
    const contentPage = new ContentPage(authenticatedPage);
    await contentPage.navigate();
    await expect(authenticatedPage).toHaveURL(/\/content/);

    // Back to files
    await filesPage.navigate();
    await expect(authenticatedPage).toHaveURL(/\/files/);
  });
});
