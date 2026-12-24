import { test, expect } from '../fixtures/auth.fixture';
import { type AdminApi, createAdminApi } from '../fixtures/api';
import { ContentPage, SchemaPage } from '../pages';

test.describe('Schema Content Flow Integration', () => {
  let admin: AdminApi;
  let schema: string;

  const field = (name: string, label: string) => ({
    name,
    label,
    type: 'string',
    optional: true,
  });

  test.beforeEach(async () => {
    admin = await createAdminApi();
    schema = `flow${Date.now()}${test.info().workerIndex}`;
    await admin.call('POST', '/schema', {
      name: schema,
      namespace: `${schema}s`,
      label_field: 'title',
      fields: [field('title', 'Title'), field('note', 'Note')],
    });
  });

  test.afterEach(async () => {
    const schemas: { name: string }[] = await admin.call('GET', '/schema');
    if (schemas.some((s) => s.name === schema)) {
      await admin.call('DELETE', `/schema/${schema}`);
    }
    await admin.dispose();
  });

  test('schema list displays available schemas', async ({
    authenticatedPage: page,
  }) => {
    await new SchemaPage(page).navigate();
    for (const name of ['Product', 'User']) {
      await expect(
        page.getByRole('main').getByRole('link', { name, exact: true }),
      ).toBeVisible();
    }
  });

  test('content form renders for schema', async ({
    authenticatedPage: page,
  }) => {
    await new ContentPage(page).navigateToCreate(schema);
    await expect(page.getByRole('textbox', { name: /^Title/ })).toBeVisible();
    await expect(page.getByRole('textbox', { name: /^Note/ })).toBeVisible();
  });

  test('schema changes reflect in content form', async ({
    authenticatedPage: page,
  }) => {
    const definition = await admin.call<{ fields: object[] }>(
      'GET',
      `/schema/${schema}`,
    );
    await admin.call('PUT', `/schema/${schema}`, {
      schema: {
        ...definition,
        fields: [...definition.fields, field('subtitle', 'Subtitle')],
      },
      rename_fields: [],
      rename_tables: [],
    });
    await new ContentPage(page).navigateToCreate(schema);
    await expect(page.getByRole('textbox', { name: /^Subtitle/ })).toBeVisible();
  });

  test('delete schema affects content access', async ({
    authenticatedPage: page,
  }) => {
    await admin.call('DELETE', `/schema/${schema}`);
    await new ContentPage(page).navigateToSchema(schema);
    await expect(page.getByRole('alert')).toContainText(`${schema} not found`);
  });
});
