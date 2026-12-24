import { expect, test } from '../fixtures/auth.fixture';

for (const width of [375, 768, 1440]) {
  test(`every part of the filter dialog can be reached at ${width} px`, async ({
    authenticatedPage: page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    const filter = {
      name: { $like: 'Product%' },
      created_at: { $gte: '2020-01-01T12:00:00Z', $lte: '2050-01-01T12:00:00Z' },
    };
    await page.goto(
      `/dash/content/product?filter=${encodeURIComponent(JSON.stringify(filter))}`,
    );
    await page.getByRole('button', { name: /^Filter/ }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByLabel('Field')).toHaveCount(2);

    // Half visible is not enough: a cut control is hard to hit and to read.
    for (const control of [
      dialog.getByLabel('Value'),
      dialog.getByLabel('Operator').first(),
      dialog.getByLabel('Operator').last(),
      dialog.getByRole('button', { name: /Jan 1, 2050/ }),
      dialog.getByRole('button', { name: 'Remove filter' }).last(),
      dialog.getByRole('button', { name: 'Apply filters' }),
    ]) {
      await expect(control).toBeInViewport({ ratio: 1 });
    }
  });
}
