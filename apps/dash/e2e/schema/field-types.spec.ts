import { test, expect } from '../fixtures/auth.fixture';
import { createAdminApi } from '../fixtures/api';
import { SchemaPage } from '../pages';

import type { Page } from '@playwright/test';

test.describe('Schema Field Types', () => {
  let page: Page;

  test.beforeEach(async ({ authenticatedPage }) => {
    page = authenticatedPage;
    await new SchemaPage(page).navigateToCreate();
  });

  const row = (label: string) =>
    page
      .getByRole('tabpanel')
      .locator('div')
      .filter({ has: page.getByRole('button', { name: label, exact: true }) })
      .filter({
        has: page.getByRole('button', { name: `Settings of field ${label}` }),
      })
      .last();

  const pickType = (type: string) =>
    page.getByRole('button', { name: type, exact: true }).first().click();

  const addField = async (type: string, name: string, label: string) => {
    await pickType(type);
    await page.getByLabel('Field name').fill(name);
    // Leaving the name fills in a label. Replace it once it is there.
    await page.keyboard.press('Tab');
    await expect(page.getByLabel('Field label')).not.toHaveValue('');
    await page.getByLabel('Field label').fill(label);
    await page.getByLabel('Field label').press('Enter');
    await expect(row(label)).toContainText(type);
  };

  const openSettings = async (label: string) => {
    await page
      .getByRole('button', { name: `Settings of field ${label}` })
      .click();
    return page.getByRole('dialog');
  };

  test('should display available field types in create mode', async () => {
    for (const type of ['Short text', 'Long text', 'Boolean', 'Int', 'UUID']) {
      await expect(
        page.getByRole('button', { name: type, exact: true }).first(),
      ).toBeVisible();
    }
  });

  for (const [title, type] of [
    ['string', 'Short text'],
    ['number', 'Int'],
    ['boolean', 'Boolean'],
    ['time/datetime', 'Time'],
    ['JSON', 'JSON'],
  ]) {
    test(`should add ${title} field`, async () => {
      await addField(type, 'test_field', 'Test Field');
    });
  }

  test('should add enum field with values', async () => {
    // An enum needs values, so the settings open before it is added.
    await pickType('Enum');
    let dialog = page.getByRole('dialog');
    await dialog.getByLabel('Name', { exact: true }).fill('state');
    await dialog.getByLabel('Label', { exact: true }).fill('State');
    await dialog.getByRole('button', { name: 'Add Enum Item' }).click();
    await dialog.getByPlaceholder('Value').fill('draft');
    await dialog.getByPlaceholder('Label', { exact: true }).fill('Draft');
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toBeHidden();

    dialog = await openSettings('State');
    await expect(dialog.getByPlaceholder('Value')).toHaveValue('draft');
  });

  test('should add relation field', async () => {
    // A relation needs a target, so the settings open before it is added.
    await pickType('Relation');
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Name', { exact: true }).fill('author');
    await dialog.getByLabel('Label', { exact: true }).fill('Author');
    await dialog.getByRole('combobox', { name: 'Relation schema' }).click();
    await page.getByRole('option', { name: 'user', exact: true }).click();
    await dialog.getByRole('radio', { name: /and the other way round/ }).click();
    await dialog.getByLabel(/^Relation field/).fill('posts');
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toBeHidden();
    await expect(row('Author')).toContainText('Relation');
  });

  test('should add file/media field', async () => {
    await pickType('File');
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Name', { exact: true }).fill('attachment');
    await dialog.getByLabel('Label', { exact: true }).fill('Attachment');
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toBeHidden();
    await expect(row('Attachment')).toContainText('File');
  });

  test('should configure field as optional', async () => {
    await addField('Short text', 'nickname', 'Nickname');
    let dialog = await openSettings('Nickname');
    await dialog.getByRole('button', { name: 'Data', exact: true }).click();
    const before = await dialog.getByLabel('Optional').isChecked();
    await dialog.getByLabel('Optional').click();
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toBeHidden();

    dialog = await openSettings('Nickname');
    await dialog.getByRole('button', { name: 'Data', exact: true }).click();
    await expect(dialog.getByLabel('Optional')).toBeChecked({
      checked: !before,
    });
  });

  test('should edit existing field', async () => {
    await addField('Short text', 'editable_field', 'Old Label');
    await page.getByRole('button', { name: 'Old Label', exact: true }).click();
    await page.getByLabel('Field label').fill('Updated Label');
    await page.getByLabel('Field label').press('Enter');
    await expect(row('Updated Label')).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Old Label', exact: true }),
    ).toHaveCount(0);
  });

  test('should remove field from schema', async () => {
    await addField('Short text', 'removable_field', 'Removable');
    await page.getByRole('button', { name: 'Delete field Removable' }).click();
    await page.getByRole('button', { name: 'Delete field', exact: true }).click();
    await expect(page.getByText('Removable')).toHaveCount(0);
  });

  test('should save the added fields', async () => {
    const name = `fields_${Date.now()}`;
    const schemaPage = new SchemaPage(page);
    await schemaPage.setSchemaName(name);
    await schemaPage.setSchemaNamespace(`${name}s`);
    await addField('Short text', 'title', 'Title');
    await addField('Int', 'stock', 'Stock');
    await schemaPage.saveButton.click();
    await expect(page).toHaveURL(/schemas\/edit/);

    const admin = await createAdminApi();
    const saved = await admin.call<{
      fields: { name: string; type: string }[];
    }>('GET', `/schema/${name}`);
    await admin.call('DELETE', `/schema/${name}`);
    await admin.dispose();
    expect(
      saved.fields.map((f) => [f.name, f.type]),
    ).toEqual(expect.arrayContaining([['title', 'string'], ['stock', 'int']]));
  });
});
