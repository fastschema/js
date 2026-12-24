import { expect, test } from '../fixtures/api.fixture';

for (const width of [375, 768, 1440]) {
  test(`the relation picker can be paged and filtered at ${width} px`, async ({
    authenticatedPage: page,
    api,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    const { items } = await api.call<{ items: { id: string }[] }>(
      'GET',
      '/content/post?limit=1',
    );
    await page.goto(`/dash/content/post/edit?id=${items[0].id}`);
    await page.getByRole('button', { name: 'Manage Category' }).click();
    const dialog = page.getByRole('dialog', { name: 'Manage Category' });
    const next = dialog.getByRole('button', { name: 'Go to next page' });
    await expect(next).toHaveCount(2);

    for (const button of [
      ...(await next.all()),
      ...(await dialog.getByRole('button', { name: 'Filter' }).all()),
    ]) {
      await expect(button).toBeInViewport({ ratio: 1 });
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      ),
    ).toBeLessThanOrEqual(0);
  });
}
