import { expect, test } from '../fixtures/auth.fixture';

test('the schema search names its list and says if it is open', async ({
  authenticatedPage: page,
}) => {
  await page.goto('/dash/users');
  const search = page.getByRole('combobox', { name: 'Search schemas' });
  await expect(search).toHaveAttribute('aria-expanded', 'false');
  const list = await search.getAttribute('aria-controls');
  await expect(page.locator(`[id="${list}"]`)).toBeAttached();

  await search.focus();
  await expect(search).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(search).toHaveAttribute('aria-expanded', 'false');
  // The hidden list must not take an Enter.
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/dash\/users$/);
});

test('the schema search closes when Tab leaves it', async ({
  authenticatedPage: page,
}) => {
  await page.goto('/dash/users');
  const search = page.getByRole('combobox', { name: 'Search schemas' });
  await search.focus();
  await expect(search).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Tab');
  await expect(search).toHaveAttribute('aria-expanded', 'false');
  // A click in the list still opens the schema.
  await search.click();
  await page.getByRole('option', { name: 'Category' }).click();
  await expect(page).toHaveURL(/\/dash\/content\/category/);
});

test('the button of a menu group says what it opens', async ({
  authenticatedPage: page,
}) => {
  await page.goto('/dash/users');
  await expect(
    page
      .getByRole('navigation', { name: 'Main' })
      .getByRole('button', { name: 'Toggle Content', exact: true }),
  ).toBeVisible();
});
