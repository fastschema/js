import { test, expect } from '../fixtures/auth.fixture';

// A comma in a Tailwind arbitrary value (`grid-cols-[1fr,350px]`) is emitted
// verbatim, and `grid-template-columns: 1fr,350px` is invalid CSS that the
// browser drops silently: the modal falls back to one column at every width.
// Asserting on the computed tracks is the only way to see it, since the layout
// still renders and no test at a phone width can tell the difference.
test.describe('File picker modal on desktop', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('lays the details pane beside the browser', async ({
    authenticatedPage: page,
  }) => {
    await page.goto('/dash/content/product');
    await page.waitForLoadState('networkidle');
    await page
      .locator('[data-slot="table-row"], table tbody tr')
      .first()
      .getByRole('link')
      .first()
      .click();
    await page.waitForURL(/edit/);
    await page.waitForLoadState('networkidle');

    await page.getByRole('button', { name: /^select file$/i }).first().click();
    await page.locator('[role="dialog"]').first().waitFor();
    await page.waitForTimeout(1000);

    const tracks = await page.evaluate(() => {
      const aside = document.querySelector('[role="dialog"] aside');
      const grid = aside?.parentElement;
      if (!grid) throw new Error('the file picker grid is not rendered');
      return getComputedStyle(grid).gridTemplateColumns;
    });

    // Two tracks, the second one 350px wide.
    expect(tracks.split(/\s+/)).toHaveLength(2);
    expect(tracks).toMatch(/\b350px$/);
  });
});
