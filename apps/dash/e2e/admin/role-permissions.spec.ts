import { test, expect } from '@playwright/test';

import {
  apiBase,
  apiLogin,
  createAdminApi,
  signedInContext,
  TEST_PASSWORD,
  uniqueName,
  type AdminApi,
} from '../fixtures/api';

const TAGS = 'api.content.tag.list';

test.describe('Permission editor', () => {
  let admin: AdminApi;
  test.beforeAll(async () => {
    admin = await createAdminApi();
  });
  test.afterAll(() => admin.dispose());

  test('a rule entered in the editor is enforced', async ({ browser }) => {
    const name = uniqueName('rule');
    const role = await admin.createRole(name, [
      { resource: TAGS, value: 'allow' },
    ]);
    await admin.createUser(name, [role.id]);
    const { token } = await apiLogin(admin.api, name, TEST_PASSWORD);
    const listTags = async () => {
      const res = await admin.api.get(`${apiBase}/api/content/tag?limit=1`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.status();
    };
    expect(await listTags()).toBe(200);

    const context = await signedInContext(browser, 'admin', '123');
    const page = await context.newPage();
    await page.goto(`/dash/roles/edit?id=${role.id}`);
    const row = page.getByRole('group', { name: TAGS, exact: true });
    const update = page.getByRole('button', { name: 'Update' });
    await expect(update).toBeDisabled();

    await row.getByRole('radio', { name: 'Rule' }).click();
    await expect(update).toBeDisabled();
    await page.getByLabel(`Rule for ${TAGS}`).fill('false');
    await update.click();
    await expect(page.getByText('Role updated successfully')).toBeVisible();
    await expect.poll(listTags).toBe(403);
    await context.close();
  });

  test('a stored modifier survives a save and is marked as not enforced', async ({
    browser,
  }) => {
    const name = uniqueName('modifier');
    const role = await admin.createRole(name, [
      { resource: TAGS, value: 'deny', modifier: 'false' },
      { resource: 'api.content.tag.update', value: 'allow' },
    ]);
    const context = await signedInContext(browser, 'admin', '123');
    const page = await context.newPage();
    await page.goto(`/dash/roles/edit?id=${role.id}`);
    const row = page.getByRole('group', { name: TAGS, exact: true });
    await expect(row.getByRole('radio', { name: 'Deny' })).toBeChecked();
    await expect(row.getByText(/not enforced/)).toBeVisible();

    await page
      .getByRole('button', { name: 'Remove api.content.tag.update' })
      .click();
    await page.getByRole('button', { name: 'Update' }).click();
    await expect(page.getByText('Role updated successfully')).toBeVisible();
    const saved = await admin.call<{
      permissions: { resource: string; value: string; modifier?: string }[];
    }>('GET', `/role/${role.id}`);
    expect(saved.permissions).toHaveLength(1);
    expect(saved.permissions[0]).toMatchObject({
      resource: TAGS,
      value: 'deny',
      modifier: 'false',
    });
    await context.close();
  });
});
