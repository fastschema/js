import { test, expect } from '../fixtures/auth.fixture';

const htmlIsDark = (page: import('@playwright/test').Page) =>
  page.evaluate(() => document.documentElement.classList.contains('dark'));

const openUserMenu = async (page: import('@playwright/test').Page) => {
  await page.locator('[data-slot="sidebar-footer"] button').first().click();
  await page.getByRole('menu').waitFor();
};

test.describe('Theme', () => {
  test('honours the OS preference when set to system', async ({
    authenticatedPage: page,
  }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/dash/');
    await page.waitForLoadState('networkidle');

    expect(await htmlIsDark(page)).toBe(true);

    // The switch must not need a reload.
    await page.emulateMedia({ colorScheme: 'light' });
    await expect.poll(() => htmlIsDark(page)).toBe(false);
  });

  test('persists an explicit choice across reloads', async ({
    authenticatedPage: page,
  }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/dash/');
    await page.waitForLoadState('networkidle');

    await openUserMenu(page);
    await page.getByRole('menuitem', { name: 'Dark' }).click();
    await page.keyboard.press('Escape');
    await expect.poll(() => htmlIsDark(page)).toBe(true);

    await page.reload();
    await page.waitForLoadState('networkidle');
    expect(await htmlIsDark(page)).toBe(true);
    expect(await page.evaluate(() => localStorage.getItem('theme'))).toBe(
      'dark',
    );
  });

  test('applies the theme before React mounts, so no flash of light', async ({
    authenticatedPage: page,
  }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/dash/');
    await page.evaluate(() => localStorage.setItem('theme', 'dark'));

    // Stop as soon as the document exists: the blocking inline script in <head>
    // has run, React has not.
    await page.goto('/dash/', { waitUntil: 'commit' });
    await page.waitForFunction(() => document.documentElement !== null);

    expect(await htmlIsDark(page)).toBe(true);
  });
});

test.describe('Sidebar', () => {
  test('collapses to icons instead of disappearing', async ({
    authenticatedPage: page,
  }) => {
    await page.goto('/dash/');
    await page.waitForLoadState('networkidle');

    const sidebar = page.locator('[data-slot="sidebar"]').first();
    await expect(sidebar).toHaveAttribute('data-state', 'expanded');

    // The toggle now lives in the sidebar footer, not in the page header.
    await page
      .locator('[data-slot="sidebar-footer"] [data-slot="sidebar-trigger"]')
      .click();

    await expect(sidebar).toHaveAttribute('data-state', 'collapsed');
    await expect(sidebar).toHaveAttribute('data-collapsible', 'icon');
    // Icon mode keeps the rail on screen; offcanvas would slide it away.
    await expect(sidebar).toBeVisible();
  });

  test('keeps a dragged width across reloads', async ({
    authenticatedPage: page,
  }) => {
    await page.goto('/dash/');
    await page.waitForLoadState('networkidle');

    const rail = page.locator('[data-slot="sidebar-rail"]');
    const box = await rail.boundingBox();
    if (!box) throw new Error('the sidebar rail is not rendered');

    await page.mouse.move(box.x + box.width / 2, box.y + 200);
    await page.mouse.down();
    await page.mouse.move(320, box.y + 200, { steps: 10 });
    await page.mouse.up();

    await expect
      .poll(() => page.evaluate(() => localStorage.getItem('sidebar_width')))
      .toBe('320');

    await page.reload();
    await page.waitForLoadState('networkidle');
    const width = await page.evaluate(() =>
      getComputedStyle(
        document.querySelector('[data-slot="sidebar-wrapper"]')!,
      ).getPropertyValue('--sidebar-width'),
    );
    expect(width.trim()).toBe('320px');
  });

  test('a click after a clamped drag still toggles the rail', async ({
    authenticatedPage: page,
  }) => {
    await page.goto('/dash/');
    await page.waitForLoadState('networkidle');

    const rail = page.locator('[data-slot="sidebar-rail"]');
    const box = await rail.boundingBox();
    if (!box) throw new Error('the sidebar rail is not rendered');

    // Drag past the max. The rail stops at 400px while the pointer keeps going,
    // so the release happens away from the button and fires no click on it.
    await page.mouse.move(box.x + box.width / 2, box.y + 200);
    await page.mouse.down();
    await page.mouse.move(900, box.y + 200, { steps: 10 });
    await page.mouse.up();

    const sidebar = page.locator('[data-slot="sidebar"]').first();
    await page.keyboard.press('Control+b');
    await expect(sidebar).toHaveAttribute('data-state', 'collapsed');

    await rail.click({ force: true });
    await expect(sidebar).toHaveAttribute('data-state', 'expanded');
  });

  test('a click on the rail does not drift the width', async ({
    authenticatedPage: page,
  }) => {
    await page.goto('/dash/');
    await page.waitForLoadState('networkidle');

    const readWidth = () =>
      page.evaluate(() =>
        getComputedStyle(
          document.querySelector('[data-slot="sidebar-wrapper"]')!,
        ).getPropertyValue('--sidebar-width'),
      );
    const before = await readWidth();

    // Under the 4px threshold: a click, not a drag.
    const rail = page.locator('[data-slot="sidebar-rail"]');
    const box = await rail.boundingBox();
    if (!box) throw new Error('the sidebar rail is not rendered');
    await page.mouse.move(box.x + box.width / 2, box.y + 200);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 2, box.y + 200);
    await page.mouse.up();

    expect(await readWidth()).toBe(before);
    expect(
      await page.evaluate(() => localStorage.getItem('sidebar_width')),
    ).toBeNull();
  });

  test('clamps the dragged width', async ({ authenticatedPage: page }) => {
    await page.goto('/dash/');
    await page.waitForLoadState('networkidle');

    const rail = page.locator('[data-slot="sidebar-rail"]');
    const box = await rail.boundingBox();
    if (!box) throw new Error('the sidebar rail is not rendered');

    await page.mouse.move(box.x + box.width / 2, box.y + 200);
    await page.mouse.down();
    await page.mouse.move(900, box.y + 200, { steps: 10 });
    await page.mouse.up();

    await expect
      .poll(() => page.evaluate(() => localStorage.getItem('sidebar_width')))
      .toBe('400');
  });
});

test.describe('Mobile sidebar', () => {
  test.use({ viewport: { width: 375, height: 667 } });

  test('opens without focusing anything focusable', async ({
    authenticatedPage: page,
  }) => {
    await page.goto('/dash/');
    await page.waitForLoadState('networkidle');

    await page.locator('[data-slot="sidebar-trigger"]').first().click();
    const sheet = page.locator('[data-mobile="true"]');
    await sheet.waitFor();
    await page.waitForTimeout(500);

    // Focus lands on the panel itself: no link, no input, so no on-screen
    // keyboard, while the focus trap stays armed.
    const focused = await page.evaluate(() => ({
      tag: document.activeElement?.tagName ?? '',
      isSheet:
        document.activeElement?.getAttribute('data-mobile') === 'true',
    }));
    expect(focused.isSheet).toBe(true);
    expect(['A', 'INPUT', 'BUTTON']).not.toContain(focused.tag);

    // Escape still closes it.
    await page.keyboard.press('Escape');
    await expect(sheet).toBeHidden();
  });
});
