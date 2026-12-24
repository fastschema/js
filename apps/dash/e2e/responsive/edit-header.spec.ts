import { expect, test } from '../fixtures/auth.fixture';
import { ContentPage } from '../pages';

for (const width of [375, 414, 768, 1024, 1440]) {
  test(`the header of an edited record fits at ${width} px`, async ({
    authenticatedPage: page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    const contentPage = new ContentPage(page);
    await contentPage.navigateToSchema('product');
    await contentPage.openFirstRecord();
    await page.getByRole('textbox', { name: /^Name/ }).pressSequentially(' x');
    await expect(page.getByText('Unsaved changes')).toBeAttached();

    const result = await page
      .locator('[data-slot="page-header"]')
      .evaluate((header) => {
        const frame = header.getBoundingClientRect();
        const title = header.querySelector('h1')!.getBoundingClientRect();
        const items = [
          ...header.querySelectorAll('button, [data-slot="badge"]'),
        ].map((element) => ({
          name: element.textContent || element.getAttribute('aria-label') || '',
          box: element.getBoundingClientRect(),
          // The copy button belongs to the detail line under the title.
          isDetail: element.getAttribute('aria-label') === 'Copy id',
        }));
        const overlaps: string[] = [];
        for (const [index, a] of items.entries()) {
          const others = [
            { name: 'title', box: title, isDetail: false },
            ...items.slice(index + 1),
          ];
          for (const b of others) {
            if (a.isDetail && b.name === 'title') continue;
            const isApart =
              a.box.right <= b.box.left ||
              b.box.right <= a.box.left ||
              a.box.bottom <= b.box.top ||
              b.box.bottom <= a.box.top;
            if (!isApart) overlaps.push(`${a.name} and ${b.name}`);
          }
        }
        return {
          titleWidth: title.width,
          overlaps,
          outside: items
            .filter(
              ({ box }) =>
                box.right > frame.right - 12 || box.bottom > frame.bottom,
            )
            .map(({ name }) => name),
        };
      });

    expect(result.overlaps).toEqual([]);
    expect(result.outside).toEqual([]);
    expect(result.titleWidth).toBeGreaterThanOrEqual(80);

    // Icons need a name when their text is hidden.
    for (const name of ['Delete', 'Discard', 'Update']) {
      await expect(
        page.getByRole('main').getByRole('button', { name, exact: true }),
      ).toBeVisible();
    }
  });
}
