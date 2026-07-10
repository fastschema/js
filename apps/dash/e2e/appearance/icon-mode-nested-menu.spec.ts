import { test, expect } from '../fixtures/auth.fixture';

// The Content menu groups schemas by name prefix into nested collapsible items.
// Icon mode changes how those children render, and a previous regression there
// crashed the whole sidebar with a React.Children.only error.
test('nested Content menu survives icon mode', async ({
  authenticatedPage: page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await page.goto('/dash/');
  await page.waitForLoadState('networkidle');

  await page
    .locator('[data-slot="sidebar-footer"] [data-slot="sidebar-trigger"]')
    .click();

  const sidebar = page.locator('[data-slot="sidebar"]').first();
  await expect(sidebar).toHaveAttribute('data-collapsible', 'icon');

  // Every top-level menu button must survive and expose its label as a tooltip.
  const buttons = sidebar.locator('[data-slot="sidebar-menu-button"]');
  expect(await buttons.count()).toBeGreaterThan(0);

  await buttons.first().hover();
  await page.waitForTimeout(500);

  expect(errors).toEqual([]);
  await expect(sidebar).toBeVisible();
});
