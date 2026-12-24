import { readFile } from 'node:fs/promises';

import { createAdminApi, uniqueName, type AdminApi } from '../fixtures/api';
import { test, expect } from '../fixtures/auth.fixture';
import { SchemaPage } from '../pages';

import type { Page } from '@playwright/test';

const zoomOf = (page: Page) =>
  page
    .locator('.react-flow__viewport')
    .evaluate((element) => new DOMMatrix(getComputedStyle(element).transform).a);
const positionOf = async (page: Page, schema: string) => {
  const box = await page.locator(`[data-id="${schema}"]`).boundingBox();
  if (!box) throw new Error(`${schema} is not shown`);
  return box;
};

test.describe('Schema ER Diagram', () => {
  let schemaPage: SchemaPage;

  test.beforeEach(async ({ authenticatedPage }) => {
    schemaPage = new SchemaPage(authenticatedPage);
    await schemaPage.navigateToDiagram();
    await expect(authenticatedPage.locator('.react-flow__node').first()).toBeVisible();
  });

  test('should navigate to diagram page', async ({ authenticatedPage: page }) => {
    await page.getByRole('link', { name: 'List', exact: true }).click();
    await expect(page).toHaveURL(/\/schemas$/);
    await page.getByRole('link', { name: 'Diagram' }).click();
    await expect(page).toHaveURL(/\/schemas\/diagram/);
  });

  test('should render ReactFlow diagram container', async ({ authenticatedPage: page }) => {
    await expect(page.getByRole('region', { name: 'Schema diagram' })).toBeVisible();
    await expect(page.locator('.react-flow')).toBeVisible();
  });

  test('should display schema nodes', async ({ authenticatedPage: page }) => {
    for (const schema of ['user', 'role', 'permission', 'file']) {
      await expect(page.locator(`[data-id="${schema}"]`)).toBeVisible();
    }
  });

  test('should display relation edges between schemas', async ({ authenticatedPage: page }) => {
    // user.roles and role.users describe the same relation.
    const relation = page.locator('.react-flow__edge[data-testid*="role.users"]');
    await expect(relation).toHaveCount(1);
    await expect(relation).toContainText('n:n');
  });

  test('should have zoom controls', async ({ authenticatedPage: page }) => {
    await expect(page.getByRole('button', { name: 'zoom in' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'zoom out' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'fit view' })).toBeVisible();
  });

  test('should zoom in diagram', async ({ authenticatedPage: page }) => {
    const before = await zoomOf(page);
    await page.getByRole('button', { name: 'zoom in' }).click();
    await expect.poll(() => zoomOf(page)).toBeGreaterThan(before);
  });

  test('should zoom out diagram', async ({ authenticatedPage: page }) => {
    const before = await zoomOf(page);
    await page.getByRole('button', { name: 'zoom out' }).click();
    await expect.poll(() => zoomOf(page)).toBeLessThan(before);
  });

  test('should fit view', async ({ authenticatedPage: page }) => {
    const before = await zoomOf(page);
    await page.getByRole('button', { name: 'zoom in' }).click();
    await page.getByRole('button', { name: 'zoom in' }).click();
    await expect.poll(() => zoomOf(page)).toBeGreaterThan(before);
    await page.getByRole('button', { name: 'fit view' }).click();
    await expect.poll(() => zoomOf(page)).toBeCloseTo(before, 2);
  });

  test('should pan diagram with mouse drag', async ({ authenticatedPage: page }) => {
    const before = await positionOf(page, 'user');
    const pane = await page.locator('.react-flow').boundingBox();
    // The corner is empty, the drag must not start on a schema.
    const start = { x: pane!.x + pane!.width - 15, y: pane!.y + 15 };
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(start.x - 100, start.y + 50, { steps: 5 });
    await page.mouse.up();
    const after = await positionOf(page, 'user');
    expect(after.x - before.x).toBeCloseTo(-100, 0);
    expect(after.y - before.y).toBeCloseTo(50, 0);
  });

  test('should have reset layout button', async ({ authenticatedPage: page }) => {
    await expect(page.getByRole('button', { name: /reset layout/i })).toBeVisible();
  });

  test('should reset layout when clicked', async ({ authenticatedPage: page }) => {
    const before = await positionOf(page, 'user');
    await page.mouse.move(before.x + 15, before.y + 8);
    await page.mouse.down();
    await page.mouse.move(before.x + 75, before.y + 48, { steps: 5 });
    await page.mouse.up();
    expect((await positionOf(page, 'user')).x).toBeGreaterThan(before.x + 30);

    await schemaPage.resetDiagramLayout();
    await expect
      .poll(async () => Math.abs((await positionOf(page, 'user')).x - before.x))
      .toBeLessThan(1);
  });

  test('should have export button with dropdown', async ({ authenticatedPage: page }) => {
    for (const [format, start] of [
      ['PNG', '\u0089PNG'],
      ['SVG', '<svg'],
    ]) {
      await page.getByRole('button', { name: /export/i }).click();
      const download = page.waitForEvent('download');
      await page.getByRole('menuitem', { name: `Export as ${format}` }).click();
      const file = await download;
      expect(file.suggestedFilename()).toBe(`schema-diagram.${format.toLowerCase()}`);
      const content = await readFile(await file.path());
      expect(content.toString('latin1').startsWith(start)).toBe(true);
    }
  });

  // The diagram was made read-only: the dialogs that created and changed
  // schemas in it are gone, and the button leads to the page for new schemas.
  test('should have create schema button in diagram', async ({ authenticatedPage: page }) => {
    await page.getByRole('link', { name: 'Create Schema' }).click();
    await expect(page).toHaveURL(/\/schemas\/new/);
  });

  test('should open the schema editor from a node', async ({ authenticatedPage: page }) => {
    await page.getByRole('link', { name: 'Edit schema user' }).click();
    await expect(page).toHaveURL(/\/schemas\/edit\?schema=user/);
    await page.goBack();
    await expect(page.locator('[data-id="user"]')).toBeVisible();
  });

  test('should display schema fields in node', async ({ authenticatedPage: page }) => {
    const user = page.locator('[data-id="user"]');
    await expect(user.locator('[data-field="username"]')).toContainText('string');
    await expect(user.locator('[data-field="roles"]')).toContainText('n:n role');
  });

  test('should highlight relation on edge hover', async ({ authenticatedPage: page }) => {
    const roles = page.locator('[data-id="user"] [data-field="roles"]');
    const relation = page.locator('.react-flow__edge[data-testid*="role.users"]');
    await expect(roles).not.toHaveAttribute('data-highlighted');
    await relation.locator('.react-flow__edge-textbg').hover();
    await expect(roles).toHaveAttribute('data-highlighted');
    await expect(relation).toContainText('user.roles');
    await expect(relation).toContainText('role.users');
  });

  test('should have dotted background pattern', async ({ authenticatedPage: page }) => {
    await expect(page.locator('.react-flow__background')).toBeVisible();
  });

  test('should hide the system schemas and show them again', async ({ authenticatedPage: page }) => {
    const user = page.locator('[data-id="user"]');
    await page.getByRole('button', { name: 'Hide system schemas' }).click();
    await expect(user).toHaveCount(0);
    await page.getByRole('button', { name: 'Show system schemas' }).click();
    await expect(user).toBeVisible();
  });

  test('should be usable with the keyboard', async ({ authenticatedPage: page }) => {
    const user = page.locator('.react-flow__node[data-id="user"]');
    const before = await positionOf(page, 'user');
    await user.focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Shift+ArrowRight');
    await expect
      .poll(async () => (await positionOf(page, 'user')).x)
      .toBeGreaterThan(before.x);
    // A schema cannot be deleted from the diagram.
    await page.keyboard.press('Backspace');
    await page.keyboard.press('Delete');
    await expect(user).toBeVisible();

    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Edit schema user' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/schemas\/edit\?schema=user/);
  });
});

test.describe('Schema ER Diagram on a phone', () => {
  test.use({ viewport: { width: 375, height: 700 } });

  test('starts readable and follows the focus', async ({ authenticatedPage: page }) => {
    await new SchemaPage(page).navigateToDiagram();
    await expect(page.locator('.react-flow__node').first()).toBeVisible();
    expect(await zoomOf(page)).toBeGreaterThan(0.4);

    const pane = (await page.locator('.react-flow').boundingBox())!;
    await page.locator('.react-flow__node').first().focus();
    await page.keyboard.press('Tab');
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('Tab');
      await expect
        .poll(async () => {
          const box = await page.locator(':focus').boundingBox();
          return !!box && box.x + box.width > pane.x && box.x < pane.x + pane.width;
        })
        .toBe(true);
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    ).toBe(true);
  });
});

test.describe('Schema ER Diagram with special relations', () => {
  let admin: AdminApi;
  const name = uniqueName('tree').toLowerCase();

  test.beforeAll(async () => {
    admin = await createAdminApi();
    const relation = (field: string, back: string, type: string, owner: boolean) => ({
      name: field,
      label: field,
      type: 'relation',
      optional: true,
      relation: { schema: name, field: back, type, owner },
    });
    await admin.call('POST', '/schema', {
      name,
      namespace: `${name}s`,
      label_field: 'title',
      fields: [
        { name: 'title', label: 'Title', type: 'string' },
        relation('parent', 'children', 'o2m', false),
        relation('children', 'parent', 'o2m', true),
        // The names of both fields make the name of the junction table.
        relation(`${name}_to`, `${name}_from`, 'm2m', false),
        relation(`${name}_from`, `${name}_to`, 'm2m', true),
      ],
    });
  });
  test.afterAll(async () => {
    await admin.call('DELETE', `/schema/${name}`);
    await admin.dispose();
  });

  test('shows the relations of a schema to itself', async ({ authenticatedPage: page }) => {
    await new SchemaPage(page).navigateToDiagram();
    const node = page.locator(`[data-id="${name}"]`);
    await expect(node.locator('[data-field="parent"]')).toContainText(`n:1 ${name}`);
    const edges = page.locator(`.react-flow__edge[data-testid*="${name}."]`);
    await expect(edges).toHaveCount(2);
    await expect(edges.filter({ hasText: 'n:n' })).toHaveCount(1);
  });
});
