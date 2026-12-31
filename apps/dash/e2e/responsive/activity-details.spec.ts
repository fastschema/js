import { createAdminApi } from '../fixtures/api';
import { test, expect } from '../fixtures/auth.fixture';

test('activity details keep a margin on a phone and scroll with the keyboard', async ({
  authenticatedPage: page,
}) => {
  // The newest entry can be from another test and too short to scroll.
  const admin = await createAdminApi();
  const schema = await admin.createSchema(
    Array.from({ length: 8 }, (_, i) => ({ type: 'string', name: `field${i}` })),
  );
  await admin.call(
    'POST',
    `/content/${schema}`,
    Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`field${i}`, 'text'])),
  );
  await admin.dispose();

  await page.setViewportSize({ width: 375, height: 420 });
  await page.goto(`/dash/activity?schema=${schema}`);
  await page.getByRole('button', { name: 'Details' }).first().click();
  const dialog = page.getByRole('dialog');
  const box = (await dialog.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(12);
  expect(box.x + box.width).toBeLessThanOrEqual(375 - 12);

  const changes = dialog.getByRole('region', { name: 'Changes' });
  await changes.focus();
  await page.keyboard.press('End');
  await expect
    .poll(() => changes.evaluate((el) => el.scrollTop))
    .toBeGreaterThan(0);
});
