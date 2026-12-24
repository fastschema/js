import { test, expect } from '../fixtures/auth.fixture';
import { ContentPage } from '../pages';

test.describe('Content CRUD Operations', () => {
  let contentPage: ContentPage;
  // Use 'user' schema which is a built-in system schema
  const testSchema = 'user';

  test.beforeEach(async ({ authenticatedPage }) => {
    contentPage = new ContentPage(authenticatedPage);
  });

  test('should navigate to content list for schema', async ({ authenticatedPage }) => {
    await contentPage.navigateToSchema(testSchema);
    await expect(authenticatedPage).toHaveURL(new RegExp(`/content/${testSchema}`));
  });

  test('should display content list table', async ({ authenticatedPage }) => {
    await contentPage.navigateToSchema(testSchema);
    await contentPage.waitForLoad();
    // Content list uses CSS grid - check for create button and list header
    await expect(contentPage.createButton).toBeVisible();
    // The schema name is the page title, rendered by the sticky page header
    const listHeader = authenticatedPage.getByRole('heading', {
      level: 1,
      name: new RegExp(testSchema, 'i'),
    });
    await expect(listHeader).toBeVisible();
  });

  test('should have create button', async ({ authenticatedPage }) => {
    await contentPage.navigateToSchema(testSchema);
    await expect(contentPage.createButton).toBeVisible();
  });

  test('should navigate to create content page', async ({ authenticatedPage }) => {
    await contentPage.navigateToCreate(testSchema);
    await expect(authenticatedPage).toHaveURL(new RegExp(`/content/${testSchema}/create`));
    await expect(contentPage.saveButton).toBeVisible();
  });

  test('should display form fields on create page', async ({ authenticatedPage }) => {
    await contentPage.navigateToCreate(testSchema);

    // Should have form elements
    const form = authenticatedPage.locator('form');
    await expect(form).toBeVisible();

    // Should have input fields
    const inputs = authenticatedPage.locator('input, textarea, select');
    const inputCount = await inputs.count();
    expect(inputCount).toBeGreaterThan(0);
  });

  // `product` comes from the test data and has more than one page of records.
  test.describe('List with records', () => {
    test.beforeEach(async () => {
      await contentPage.navigateToSchema('product');
      await expect(contentPage.rows.first()).toBeVisible();
    });

    test('should display pagination controls', async ({ authenticatedPage: page }) => {
      await expect(page.getByText(/^Page 1 of \d+$/)).toBeVisible();
      await expect(contentPage.paginationNext).toBeEnabled();
      await expect(contentPage.paginationPrev).toBeDisabled();
    });

    test('should have filter button', async ({ authenticatedPage: page }) => {
      await contentPage.filterButton.click();
      await expect(page.getByRole('button', { name: 'Add filter' })).toBeVisible();
    });

    test('should navigate to next page', async ({ authenticatedPage: page }) => {
      const first = await contentPage.rows.first().innerText();
      await contentPage.paginationNext.click();
      await expect(page.getByText(/^Page 2 of \d+$/)).toBeVisible();
      await expect(contentPage.rows.first()).not.toHaveText(first);
    });

    test('should navigate to edit page when clicking row', async ({
      authenticatedPage: page,
    }) => {
      await contentPage.openFirstRecord();
      await expect(page).toHaveURL(/\/content\/product\/edit\?id=/);
    });

    test('should display content data in table rows', async () => {
      await expect(contentPage.rows).toHaveCount(10);
      await expect(contentPage.rows.first()).toContainText(/Product \d+/);
    });

    test('should select content row with checkbox', async ({
      authenticatedPage: page,
    }) => {
      const checkbox = contentPage.rows
        .first()
        .getByRole('checkbox', { name: 'Select row' });
      await checkbox.click();
      await expect(checkbox).toBeChecked();
      await expect(page.getByText('1 selected')).toBeVisible();
    });

    test('should show edit form header', async ({ authenticatedPage: page }) => {
      await contentPage.openFirstRecord();
      await expect(
        page.getByRole('heading', { level: 1, name: 'Edit Product' }),
      ).toBeVisible();
    });

    test('should have save/update button on edit page', async ({
      authenticatedPage: page,
    }) => {
      await contentPage.openFirstRecord();
      await expect(
        page.getByRole('button', { name: 'Update', exact: true }),
      ).toBeVisible();
    });

    test('should change items per page', async ({ authenticatedPage: page }) => {
      await page.getByRole('main').getByRole('combobox').click();
      await page.getByRole('option', { name: '20', exact: true }).click();
      await expect.poll(() => contentPage.rows.count()).toBeGreaterThan(10);
    });

    test('should display column headers', async ({ authenticatedPage: page }) => {
      for (const name of ['Name', 'Description', 'Image', 'Created At']) {
        await expect(
          page.getByRole('main').getByRole('button', { name, exact: true }),
        ).toBeVisible();
      }
    });

    test('should sort by column when clicking header', async ({
      authenticatedPage: page,
    }) => {
      const names = async () =>
        (await contentPage.rows.allInnerTexts()).map(
          (text) => /Product \d+/.exec(text)?.[0] ?? '',
        );
      for (const direction of ['Asc', 'Desc']) {
        await page
          .getByRole('main')
          .getByRole('button', { name: 'Name', exact: true })
          .click();
        await page.getByRole('menuitem', { name: direction }).click();
        await expect
          .poll(async () => {
            const shown = await names();
            const sorted = [...shown].sort();
            if (direction === 'Desc') sorted.reverse();
            return shown.join() === sorted.join();
          })
          .toBe(true);
      }
    });
  });

  test('should show create form header', async ({ authenticatedPage }) => {
    await contentPage.navigateToCreate(testSchema);

    // Should show "Create [Schema]" header
    const header = authenticatedPage.locator('h2, h1').filter({ hasText: /create/i });
    await expect(header).toBeVisible();
  });

  test('should say so when the schema does not exist', async ({
    authenticatedPage,
  }) => {
    await contentPage.navigateToSchema('nonexistent_test_schema');
    await expect(
      authenticatedPage.getByText(/nonexistent_test_schema/).first(),
    ).toBeVisible();
    await expect(contentPage.rows).toHaveCount(0);
  });
});
