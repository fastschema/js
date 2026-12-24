import { expect, test } from '../fixtures/auth.fixture';

test('the content address opens the first schema of the menu', async ({
  authenticatedPage: page,
}) => {
  await page.goto('/dash/content');
  await expect(page).toHaveURL(/\/dash\/content\/category$/);
  await expect(
    page.getByRole('heading', { level: 1, name: 'Category' }),
  ).toBeVisible();
});
