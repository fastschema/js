import { type Page, type Locator } from '@playwright/test';
import { BasePage } from './base.page';

export class SchemaPage extends BasePage {
  readonly schemaList: Locator;
  readonly createButton: Locator;
  readonly searchInput: Locator;
  readonly saveButton: Locator;
  readonly editButton: Locator;
  readonly deleteLink: Locator;

  constructor(page: Page) {
    super(page);
    // Schema list uses CSS grid, not HTML table - look for the container with checkboxes
    this.schemaList = page.locator('[role="checkbox"][aria-label="Select all"]').locator('..').locator('..').locator('..');
    this.createButton = page.getByRole('link', { name: 'Create', exact: true });
    this.searchInput = page.getByPlaceholder(/search/i);
    // The header Save is the only type=submit button; scope to it so the
    // selector never matches the type="button" Save inside an edit popover/modal.
    this.saveButton = page.locator('button[type="submit"]').filter({ hasText: /save/i });
    this.editButton = page.getByRole('button', { name: /edit/i }).first();
    this.deleteLink = page.getByRole('link', { name: /delete/i });
  }

  get url(): string {
    return '/dash/schemas';
  }

  async navigateToCreate(): Promise<void> {
    await this.page.goto('/dash/schemas/new');
    await this.waitForLoad();
  }

  async navigateToEdit(schemaName: string): Promise<void> {
    await this.page.goto(`/dash/schemas/edit?schema=${schemaName}`);
    await this.waitForLoad();
  }

  async navigateToDiagram(): Promise<void> {
    await this.page.goto('/dash/schemas/diagram');
    await this.waitForLoad();
  }

  // Schema name/namespace are edited inline in the header bar (no modal).
  async setSchemaName(name: string): Promise<void> {
    await this.page.getByRole('button', { name: 'Edit schema name' }).click();
    const input = this.page.getByRole('textbox', { name: 'schema name' });
    await input.fill(name);
    await input.press('Enter');
  }

  async setSchemaNamespace(namespace: string): Promise<void> {
    await this.page.getByRole('button', { name: 'Edit namespace' }).click();
    const input = this.page.getByRole('textbox', { name: 'namespace' });
    await input.fill(namespace);
    await input.press('Enter');
  }

  // Diagram page methods
  async getDiagramNodes(): Promise<Locator> {
    return this.page.locator('.react-flow__node');
  }

  async getDiagramEdges(): Promise<Locator> {
    return this.page.locator('.react-flow__edge');
  }

  async resetDiagramLayout(): Promise<void> {
    const resetButton = this.page.getByRole('button', { name: /reset layout/i });
    await resetButton.click();
  }
}
