import { type Page, type Locator, expect } from '@playwright/test';
import { BasePage } from './base.page';

export interface FieldConfig {
  name: string;
  label: string;
  type: 'string' | 'number' | 'bool' | 'time' | 'json' | 'uuid' | 'enum' | 'relation' | 'file';
  optional?: boolean;
}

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
    this.createButton = page.getByRole('link', { name: /create schema/i });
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

  async getSchemaItems(): Promise<Locator> {
    return this.schemaList.locator('tr, [data-testid="schema-item"], .schema-item');
  }

  async clickSchema(name: string): Promise<void> {
    await this.page.getByText(name).click();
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

  async fillSchemaName(name: string): Promise<void> {
    await this.setSchemaName(name);
  }

  async fillSchemaNamespace(namespace: string): Promise<void> {
    await this.setSchemaNamespace(namespace);
  }

  async selectLabelField(fieldName: string): Promise<void> {
    const labelFieldSelect = this.page.locator('button[name="label_field"], [id="label_field"]');
    await labelFieldSelect.click();
    await this.page.getByRole('option', { name: fieldName }).click();
  }

  async addField(field: FieldConfig): Promise<void> {
    // Find the field type button in available fields and click +
    const fieldTypeButton = this.page
      .locator(`[data-testid="available-field-${field.type}"], .available-field`)
      .filter({ hasText: new RegExp(field.type, 'i') })
      .getByRole('button');

    if (await fieldTypeButton.count() > 0) {
      await fieldTypeButton.first().click();
    } else {
      // Alternative: look for Plus button next to field type label
      await this.page.getByText(field.type, { exact: false }).first().click();
    }

    // Wait for field settings dialog
    await this.page.waitForSelector('[role="dialog"]', { timeout: 5000 });

    // Fill field name
    const nameInput = this.page.locator('input[name="name"]');
    if (await nameInput.isVisible()) {
      await nameInput.clear();
      await nameInput.fill(field.name);
    }

    // Fill field label
    const labelInput = this.page.locator('input[name="label"]');
    if (await labelInput.isVisible()) {
      await labelInput.clear();
      await labelInput.fill(field.label);
    }

    // Handle optional checkbox
    if (field.optional !== undefined) {
      const optionalCheckbox = this.page.locator('input[name="optional"], [id="optional"]');
      if (await optionalCheckbox.isVisible()) {
        if (field.optional) {
          await optionalCheckbox.check();
        } else {
          await optionalCheckbox.uncheck();
        }
      }
    }

    // Save the field (look for Save button in dialog)
    const saveFieldButton = this.page.getByRole('dialog').getByRole('button', { name: /save|add|confirm/i });
    if (await saveFieldButton.isVisible()) {
      await saveFieldButton.click();
    }
  }

  async createSchema(name: string, fields: FieldConfig[] = []): Promise<void> {
    await this.navigateToCreate();

    // Set schema name/namespace inline in the header bar
    await this.setSchemaName(name);
    await this.setSchemaNamespace(name + 's');

    // Add fields
    for (const field of fields) {
      await this.addField(field);
    }

    // Save schema
    await this.saveButton.click();
    await this.waitForLoad();
  }

  async editSchema(name: string): Promise<void> {
    await this.navigateToEdit(name);
  }

  async deleteSchema(name: string): Promise<void> {
    await this.navigate();
    await this.waitForLoad();

    // Find the schema row and click delete
    const schemaRow = this.page.locator('tr').filter({ hasText: name });
    const deleteLink = schemaRow.getByRole('link', { name: /delete/i });

    // Setup dialog handler for confirm
    this.page.once('dialog', async (dialog) => {
      await dialog.accept();
    });

    await deleteLink.click();
    await this.waitForLoad();
  }

  async schemaExists(name: string): Promise<boolean> {
    await this.navigate();
    await this.waitForLoad();
    const schemaLink = this.page.getByRole('link', { name: new RegExp(name, 'i') });
    return await schemaLink.isVisible();
  }

  // Diagram page methods
  async getDiagramNodes(): Promise<Locator> {
    return this.page.locator('.react-flow__node');
  }

  async getDiagramEdges(): Promise<Locator> {
    return this.page.locator('.react-flow__edge');
  }

  async zoomDiagram(direction: 'in' | 'out'): Promise<void> {
    const zoomButton = this.page.locator(`.react-flow__controls-button.react-flow__controls-zoom${direction}`);
    await zoomButton.click();
  }

  async resetDiagramLayout(): Promise<void> {
    const resetButton = this.page.getByRole('button', { name: /reset layout/i });
    await resetButton.click();
  }

  async exportDiagram(format: 'png' | 'svg'): Promise<void> {
    const exportButton = this.page.getByRole('button', { name: /export/i });
    await exportButton.click();

    const formatOption = this.page.getByRole('menuitem', { name: new RegExp(format, 'i') });
    await formatOption.click();
  }
}
