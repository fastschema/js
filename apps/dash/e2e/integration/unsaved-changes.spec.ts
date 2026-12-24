import { expect, test } from '../fixtures/auth.fixture';

import type { Page } from '@playwright/test';

const username = (page: Page) => page.locator('#username');
const filesLink = (page: Page) =>
  page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Files', exact: true });

/** Types into the new user form, which was opened from the list of users. */
async function changeForm(page: Page) {
  await page.goto('/dash/users');
  await page.getByRole('main').getByRole('link', { name: 'Create' }).click();
  await username(page).fill('half-typed');
  await expect(page.getByText('Unsaved changes')).toBeAttached();
}

test.describe('Leaving a changed form', () => {
  test('stays, keeps the input and gives the focus back', async ({
    authenticatedPage: page,
  }) => {
    await changeForm(page);
    await filesLink(page).focus();
    await page.keyboard.press('Enter');

    const dialog = page.getByRole('alertdialog');
    const keep = dialog.getByRole('button', { name: 'Keep editing' });
    await expect(keep).toBeFocused();
    await page.keyboard.press('Enter');

    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/\/users\/create$/);
    await expect(username(page)).toHaveValue('half-typed');
    await expect(filesLink(page)).toBeFocused();
  });

  test('leaves after "Discard changes"', async ({
    authenticatedPage: page,
  }) => {
    await changeForm(page);
    await filesLink(page).click();
    await page.getByRole('button', { name: 'Discard changes' }).click();
    await expect(page).toHaveURL(/\/files/);
    await expect(page.getByRole('alertdialog')).toBeHidden();

    // The next page has nothing to lose.
    await page
      .getByRole('navigation', { name: 'Main' })
      .getByRole('link', { name: 'Activity' })
      .click();
    await expect(page).toHaveURL(/\/activity/);
  });

  test('asks for the Back button of the browser, each time', async ({
    authenticatedPage: page,
  }) => {
    await changeForm(page);
    for (let i = 0; i < 2; i++) {
      await page.evaluate(() => window.history.back());
      await page.getByRole('alertdialog').waitFor();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('alertdialog')).toBeHidden();
      await expect(page).toHaveURL(/\/users\/create$/);
      await expect(username(page)).toHaveValue('half-typed');
    }

    await page.evaluate(() => window.history.back());
    await page.getByRole('button', { name: 'Discard changes' }).click();
    await expect(page).toHaveURL(/\/users$/);
  });

  test('a reload is still guarded by the browser', async ({
    authenticatedPage: page,
  }) => {
    await changeForm(page);
    const asked = page.waitForEvent('dialog');
    const reload = page.reload().catch(() => undefined);
    const dialog = await asked;
    expect(dialog.type()).toBe('beforeunload');
    await dialog.accept();
    await reload;
  });
});
