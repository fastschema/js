import { test, expect } from '../fixtures/auth.fixture';
import { type AdminApi, createAdminApi } from '../fixtures/api';
import { ContentPage } from '../pages';

import type { Page } from '@playwright/test';

// `category` of the `post` schema from the test data holds one record. Each
// test that changes a relation uses a post of its own.
test.describe('Content Relations', () => {
  let page: Page;
  let contentPage: ContentPage;
  let admin: AdminApi;
  let category: { id: string; name: string };
  const posts: string[] = [];

  test.beforeAll(async () => {
    admin = await createAdminApi();
    category = (
      await admin.call<{ items: (typeof category)[] }>(
        'GET',
        '/content/category?limit=1',
      )
    ).items[0];
  });

  test.afterAll(async () => {
    for (const id of posts) await admin.call('DELETE', `/content/post/${id}`);
    await admin.dispose();
  });

  test.beforeEach(({ authenticatedPage }) => {
    page = authenticatedPage;
    contentPage = new ContentPage(page);
  });

  const createPost = async (data: object = {}): Promise<string> => {
    const { id } = await admin.call('POST', '/content/post', {
      title: 'Relation test',
      slug: `relation-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      ...data,
    });
    posts.push(id);
    return id;
  };

  const categoryField = () =>
    page
      .getByRole('group')
      .filter({ hasText: /^Category/ })
      .filter({ has: page.getByRole('button', { name: /^(Select|Manage) Category$/ }) })
      .last();

  const openPicker = async (action: 'Select' | 'Manage') => {
    await categoryField()
      .getByRole('button', { name: `${action} Category` })
      .click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('link').first()).toBeVisible();
    return dialog;
  };

  const rows = (dialog: ReturnType<Page['getByRole']>) =>
    dialog.getByRole('checkbox', { name: 'Select row' });

  test('should display relation field in form', async () => {
    await contentPage.navigateToCreate('post');
    await expect(
      categoryField().getByRole('button', { name: 'Select Category' }),
    ).toBeVisible();
  });

  test('should open relation picker dialog', async () => {
    await contentPage.navigateToCreate('post');
    const dialog = await openPicker('Select');
    await expect(
      dialog.getByRole('heading', { name: 'Select Category' }),
    ).toBeVisible();
  });

  test('should display available records in relation picker', async () => {
    await contentPage.navigateToCreate('post');
    const dialog = await openPicker('Select');
    await expect(
      dialog.getByRole('link', { name: category.name, exact: true }),
    ).toBeVisible();
  });

  test('should select single relation', async () => {
    await contentPage.navigateToCreate('post');
    const dialog = await openPicker('Select');
    const name = await dialog.getByRole('link').nth(1).innerText();
    await rows(dialog).first().click();
    await dialog.getByRole('button', { name: 'Confirm (1)' }).click();

    await expect(dialog).toBeHidden();
    await expect(categoryField()).toContainText(name);
  });

  test('should select multiple relations for many-to-many', async () => {
    await contentPage.navigateToCreate('user');
    await page.getByRole('button', { name: 'Select Roles' }).click();
    const dialog = page.getByRole('dialog');
    await rows(dialog).first().click();
    await rows(dialog).nth(1).click();
    await dialog.getByRole('button', { name: 'Confirm (2)' }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByRole('button', { name: /^Remove / })).toHaveCount(2);
  });

  test('should clear relation selection', async () => {
    await contentPage.navigateToCreate('post');
    const dialog = await openPicker('Select');
    await rows(dialog).first().click();
    await expect(dialog.getByRole('button', { name: 'Confirm (1)' })).toBeVisible();

    await dialog.getByRole('button', { name: 'Clear' }).click();
    await expect(dialog.getByRole('button', { name: 'Confirm (0)' })).toBeVisible();
    await expect(rows(dialog).first()).not.toBeChecked();
  });

  test('should close relation picker without selecting', async () => {
    await contentPage.navigateToCreate('post');
    const dialog = await openPicker('Select');
    await rows(dialog).first().click();
    await page.keyboard.press('Escape');

    await expect(dialog).toBeHidden();
    await expect(page.getByRole('button', { name: /^Remove / })).toHaveCount(0);
  });

  test('should display selected relation value', async () => {
    const id = await createPost({ category: { id: category.id } });
    await contentPage.navigateToEdit('post', id);
    await expect(categoryField()).toContainText(category.name);
  });

  test('should show relation picker in manage mode for existing content', async () => {
    const id = await createPost({ category: { id: category.id } });
    await contentPage.navigateToEdit('post', id);
    const dialog = await openPicker('Manage');
    await expect(dialog.getByText('Connected')).toBeVisible();
    await expect(dialog.getByText('Available')).toBeVisible();
  });

  test('should attach relation in manage mode', async () => {
    const id = await createPost();
    await contentPage.navigateToEdit('post', id);
    const dialog = await openPicker('Manage');
    await rows(dialog).first().click();
    const attached = page.waitForResponse(
      (res) => res.request().method() === 'PUT' && res.ok(),
    );
    await dialog.getByRole('button', { name: 'Attach' }).click();
    await attached;

    const post = await admin.call<{ category?: typeof category }>(
      'GET',
      `/content/post/${id}?select=category`,
    );
    if (!post.category) throw new Error('The post has no category');
    await page.reload();
    await expect(categoryField()).toContainText(post.category.name);
  });

  test('should detach relation in manage mode', async () => {
    const id = await createPost({ category: { id: category.id } });
    await contentPage.navigateToEdit('post', id);
    const dialog = await openPicker('Manage');
    // The connected records come first.
    await rows(dialog).first().click();
    const detached = page.waitForResponse(
      (res) => res.request().method() === 'PUT' && res.ok(),
    );
    await dialog.getByRole('button', { name: 'Detach' }).click();
    await detached;

    const post = await admin.call<{ category?: typeof category }>(
      'GET',
      `/content/post/${id}?select=category`,
    );
    expect(post.category ?? null).toBeNull();
  });

  test('should filter available records in relation picker', async () => {
    await contentPage.navigateToCreate('post');
    const dialog = await openPicker('Select');
    // The picker filters through the same dialog as the content list.
    await dialog.getByRole('button').first().click();
    await expect(
      page.getByRole('button', { name: 'Apply filters' }),
    ).toBeVisible();
  });
});
