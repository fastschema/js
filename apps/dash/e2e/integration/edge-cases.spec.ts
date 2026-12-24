import { test, expect } from '../fixtures/auth.fixture';
import { createAdminApi } from '../fixtures/api';
import { ContentPage, SchemaPage } from '../pages';

test.describe('Edge Cases', () => {
  test.describe('Unusual text', () => {
    for (const [title, name] of [
      ['long text', 'Long '.repeat(60).trim()],
      ['special characters', `<b>bold</b> & "quoted" 'text' ${Date.now()}`],
      ['unicode characters', `Tiếng Việt 日本語 ${Date.now()}`],
    ]) {
      test(`the list and the form show ${title} as it is`, async ({
        authenticatedPage: page,
      }) => {
        const admin = await createAdminApi();
        const { id } = await admin.call('POST', '/content/product', { name });
        try {
          const filter = encodeURIComponent(JSON.stringify({ id: { $eq: id } }));
          await page.goto(`/dash/content/product?filter=${filter}`);
          await expect(
            page.getByRole('link', { name, exact: true }),
          ).toBeVisible();
          expect(
            await page.evaluate(
              () =>
                document.documentElement.scrollWidth -
                document.documentElement.clientWidth,
            ),
          ).toBe(0);

          await new ContentPage(page).navigateToEdit('product', id);
          await expect(page.getByRole('textbox', { name: /^Name/ })).toHaveValue(
            name,
          );
          // The breadcrumbs show the name as well.
          await page.setViewportSize({ width: 768, height: 800 });
          await expect
            .poll(() =>
              page.evaluate(
                () => document.documentElement.scrollWidth - window.innerWidth,
              ),
            )
            .toBeLessThanOrEqual(0);
        } finally {
          await admin.call('DELETE', `/content/product/${id}`);
          await admin.dispose();
        }
      });
    }
  });

  test('a filter without a match shows an empty state', async ({
    authenticatedPage: page,
  }) => {
    const filter = encodeURIComponent('{"name":{"$eq":"no such product"}}');
    await page.goto(`/dash/content/product?filter=${filter}`);
    await expect(
      page.getByText('No records match the current filter'),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Clear filters' }).click();
    await expect(new ContentPage(page).rows.first()).toBeVisible();
  });

  test.describe('Network', () => {
    test('page loads despite slow network', async ({
      authenticatedPage: page,
    }) => {
      await page.route('**/*', async (route) => {
        await new Promise((resolve) => setTimeout(resolve, 100));
        await route.continue();
      });
      await new SchemaPage(page).navigate();
      await expect(
        page.getByRole('link', { name: 'Create', exact: true }),
      ).toBeVisible();
    });
  });

  test('rapid navigation ends on the last page', async ({
    authenticatedPage: page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(String(error)));
    for (const name of ['Schemas', 'Users', 'Files', 'Activity', 'Users']) {
      await page
        .locator('[data-slot="sidebar"]')
        .getByRole('link', { name, exact: true })
        .click({ noWaitAfter: true });
    }
    await expect(
      page.getByRole('heading', { level: 1, name: 'Users' }),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/dash\/users/);
    expect(errors).toEqual([]);
  });
});
