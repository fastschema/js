import { expect, test } from '../fixtures/auth.fixture';

test('the first Tab offers to skip the sidebar', async ({
  authenticatedPage: page,
}) => {
  await page.goto('/dash/users');
  await page.getByRole('heading', { level: 1, name: 'Users' }).waitFor();
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();

  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('main').locator(':focus')).toHaveCount(1);
  await expect(page).toHaveURL(/\/dash\/users$/);
});

test('the sidebar is a landmark with a navigation', async ({
  authenticatedPage: page,
}) => {
  await page.goto('/dash/users');
  const sidebar = page.getByRole('complementary', { name: 'Sidebar' });
  await expect(
    sidebar
      .getByRole('navigation', { name: 'Main' })
      .getByRole('link', { name: 'Users', exact: true }),
  ).toBeVisible();
});

test('a reader who wants less motion gets no menu animation', async ({
  authenticatedPage: page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/dash/content/product');
  await page.getByRole('main').getByRole('button', { name: 'View' }).click();
  const duration = await page
    .getByRole('menu')
    .evaluate((menu) => parseFloat(getComputedStyle(menu).animationDuration));
  expect(duration).toBeLessThan(0.001);
});
