import { test, expect } from '../fixtures/auth.fixture';

// iPhone SE, the narrowest viewport we support.
const MOBILE_VIEWPORT = { width: 375, height: 667 };

// Routes that render a data table or a card grid. Anything that overflows the
// document horizontally forces the whole page to pan sideways on a phone.
const ROUTES = [
  '/dash/',
  '/dash/files',
  '/dash/schemas',
  '/dash/content/post',
  '/dash/users',
  '/dash/roles',
  '/dash/activity',
];

const documentOverflowPx = (page: import('@playwright/test').Page) =>
  page.evaluate(() => {
    const root = document.documentElement;
    return root.scrollWidth - root.clientWidth;
  });

// Dialogs clip rather than scroll (overflow-x: hidden), so content wider than
// the dialog is simply unreachable on a phone.
const dialogOverflowPx = (page: import('@playwright/test').Page) =>
  page.evaluate(() => {
    const dialog = document.querySelector('[role="dialog"]');
    if (!dialog) throw new Error('no dialog is open');
    return dialog.scrollWidth - dialog.clientWidth;
  });

const openFirstRowEditor = async (
  page: import('@playwright/test').Page,
  schema: string,
) => {
  await page.goto(`/dash/content/${schema}`);
  await page.waitForLoadState('networkidle');
  await page
    .locator('[data-slot="table-row"], table tbody tr')
    .first()
    .getByRole('link')
    .first()
    .click();
  await page.waitForURL(/edit/);
  await page.waitForLoadState('networkidle');
};

test.describe('Mobile viewport has no horizontal overflow', () => {
  test.use({ viewport: MOBILE_VIEWPORT });

  for (const route of ROUTES) {
    test(`${route} fits the viewport`, async ({ authenticatedPage }) => {
      await authenticatedPage.goto(route);
      await authenticatedPage.waitForLoadState('networkidle');

      expect(await documentOverflowPx(authenticatedPage)).toBe(0);
    });
  }

  test('relation picker in manage mode fits the dialog', async ({
    authenticatedPage: page,
  }) => {
    await openFirstRowEditor(page, 'post');
    await page.getByRole('button', { name: /select|manage/i }).first().click();
    await page.locator('[role="dialog"]').first().waitFor();
    await page.waitForTimeout(1000);

    expect(await dialogOverflowPx(page)).toBe(0);
    expect(await documentOverflowPx(page)).toBe(0);
  });

  test('file picker modal fits the dialog', async ({
    authenticatedPage: page,
  }) => {
    await openFirstRowEditor(page, 'product');
    await page.getByRole('button', { name: /^select file$/i }).first().click();
    await page.locator('[role="dialog"]').first().waitFor();
    await page.waitForTimeout(1000);

    expect(await dialogOverflowPx(page)).toBe(0);
    expect(await documentOverflowPx(page)).toBe(0);
  });
});
