import { type Page, type Locator } from '@playwright/test';
import { BasePage } from './base.page';

export class ContentPage extends BasePage {
  readonly contentList: Locator;
  readonly createButton: Locator;
  readonly searchInput: Locator;
  readonly deleteButton: Locator;
  readonly saveButton: Locator;
  readonly filterButton: Locator;
  readonly paginationNext: Locator;
  readonly paginationPrev: Locator;

  constructor(page: Page) {
    super(page);
    this.contentList = page.locator('table, [data-testid="content-list"], .content-list');
    this.createButton = page.getByRole('link', { name: /create/i });
    this.searchInput = page.getByPlaceholder(/search/i);
    this.deleteButton = page.getByRole('button', { name: /delete/i });
    this.saveButton = page.getByRole('button', { name: /create|update|save/i });
    this.filterButton = page.getByRole('button', { name: /filter/i });
    this.paginationNext = page.getByRole('button', { name: /next|›/i });
    this.paginationPrev = page.getByRole('button', { name: /prev|‹/i });
  }

  get url(): string {
    return '/dash/content';
  }

  async navigateToSchema(schemaName: string): Promise<void> {
    await this.page.goto(`/dash/content/${schemaName}`);
    await this.waitForLoad();
  }

  async navigateToCreate(schemaName: string): Promise<void> {
    await this.page.goto(`/dash/content/${schemaName}/create`);
    await this.waitForLoad();
  }

  async navigateToEdit(schemaName: string, id: number | string): Promise<void> {
    await this.page.goto(`/dash/content/${schemaName}/edit?id=${id}`);
    await this.waitForLoad();
  }

  async getContentRows(): Promise<Locator> {
    return this.contentList.locator('tbody tr, [data-testid="content-row"]');
  }

  async getRowCount(): Promise<number> {
    const rows = await this.getContentRows();
    return await rows.count();
  }

  async fillField(fieldName: string, value: string | number | boolean): Promise<void> {
    const field = this.page.locator(`[name="${fieldName}"], [id="${fieldName}"]`).first();

    if (typeof value === 'boolean') {
      const checkbox = field.locator('input[type="checkbox"]');
      if (await checkbox.isVisible()) {
        if (value) {
          await checkbox.check();
        } else {
          await checkbox.uncheck();
        }
      }
    } else {
      // Check for input, textarea, or select
      const input = field.locator('input, textarea');
      if (await input.isVisible()) {
        await input.clear();
        await input.fill(String(value));
      } else {
        // It might be a content-editable or other custom input
        await field.fill(String(value));
      }
    }
  }

  async fillStringField(fieldName: string, value: string): Promise<void> {
    const input = this.page.locator(`input[name="${fieldName}"], textarea[name="${fieldName}"]`).first();
    if (await input.isVisible()) {
      await input.clear();
      await input.fill(value);
    }
  }

  async fillNumberField(fieldName: string, value: number): Promise<void> {
    const input = this.page.locator(`input[name="${fieldName}"]`).first();
    if (await input.isVisible()) {
      await input.clear();
      await input.fill(String(value));
    }
  }

  async fillBooleanField(fieldName: string, value: boolean): Promise<void> {
    const checkbox = this.page.locator(`[name="${fieldName}"] input[type="checkbox"], input[name="${fieldName}"]`);
    if (value) {
      await checkbox.check();
    } else {
      await checkbox.uncheck();
    }
  }

  async selectEnumField(fieldName: string, value: string): Promise<void> {
    const selectTrigger = this.page.locator(`[name="${fieldName}"], button[id="${fieldName}"]`).first();
    await selectTrigger.click();
    await this.page.getByRole('option', { name: value }).click();
  }

  async fillDateField(fieldName: string, value: string): Promise<void> {
    const input = this.page.locator(`input[name="${fieldName}"]`).first();
    await input.clear();
    await input.fill(value);
  }

  async fillJsonField(fieldName: string, value: object): Promise<void> {
    const textarea = this.page.locator(`textarea[name="${fieldName}"]`).first();
    if (await textarea.isVisible()) {
      await textarea.clear();
      await textarea.fill(JSON.stringify(value, null, 2));
    }
  }

  async openRelationPicker(fieldName: string): Promise<void> {
    const relationButton = this.page
      .locator(`[data-field="${fieldName}"]`)
      .getByRole('button', { name: /select/i });

    if (await relationButton.isVisible()) {
      await relationButton.click();
    } else {
      // Alternative selector
      const altButton = this.page.getByRole('button', { name: new RegExp(`select.*${fieldName}`, 'i') });
      await altButton.click();
    }

    await this.page.waitForSelector('[role="dialog"]');
  }

  async selectRelation(ids: number[]): Promise<void> {
    // In the relation picker dialog, select items by clicking rows
    for (const id of ids) {
      const row = this.page.getByRole('dialog').locator('tr').filter({ hasText: String(id) });
      await row.click();
    }

    // Confirm selection
    const confirmButton = this.page.getByRole('dialog').getByRole('button', { name: /confirm/i });
    await confirmButton.click();
  }

  async uploadFile(fieldName: string, filePath: string): Promise<void> {
    const fileInput = this.page.locator(`input[type="file"][name="${fieldName}"]`);
    await fileInput.setInputFiles(filePath);
  }

  async createContent(schemaName: string, data: Record<string, unknown>): Promise<void> {
    await this.navigateToCreate(schemaName);

    for (const [fieldName, value] of Object.entries(data)) {
      if (typeof value === 'string') {
        await this.fillStringField(fieldName, value);
      } else if (typeof value === 'number') {
        await this.fillNumberField(fieldName, value);
      } else if (typeof value === 'boolean') {
        await this.fillBooleanField(fieldName, value);
      } else if (typeof value === 'object' && value !== null) {
        await this.fillJsonField(fieldName, value as object);
      }
    }

    await this.saveButton.click();
    await this.waitForLoad();
  }

  async editContent(schemaName: string, id: number, data: Record<string, unknown>): Promise<void> {
    await this.navigateToEdit(schemaName, id);

    for (const [fieldName, value] of Object.entries(data)) {
      if (typeof value === 'string') {
        await this.fillStringField(fieldName, value);
      } else if (typeof value === 'number') {
        await this.fillNumberField(fieldName, value);
      } else if (typeof value === 'boolean') {
        await this.fillBooleanField(fieldName, value);
      }
    }

    await this.saveButton.click();
    await this.waitForLoad();
  }

  async deleteContent(schemaName: string, id: number): Promise<void> {
    await this.navigateToSchema(schemaName);

    // Find row with the ID and select it
    const row = this.contentList.locator('tr').filter({ hasText: String(id) });
    const checkbox = row.locator('input[type="checkbox"]');
    await checkbox.check();

    // Setup dialog handler for confirm
    this.page.once('dialog', async (dialog) => {
      await dialog.accept();
    });

    // Click delete button
    await this.deleteButton.click();
    await this.waitForLoad();
  }

  async applyFilter(field: string, operator: string, value: string): Promise<void> {
    await this.filterButton.click();
    await this.page.waitForSelector('[role="dialog"], .filter-panel');

    // Add filter condition
    const addFilterButton = this.page.getByRole('button', { name: /add filter|add condition/i });
    if (await addFilterButton.isVisible()) {
      await addFilterButton.click();
    }

    // Select field
    const fieldSelect = this.page.locator('select, [role="combobox"]').first();
    await fieldSelect.click();
    await this.page.getByRole('option', { name: field }).click();

    // Select operator
    const operatorSelect = this.page.locator('select, [role="combobox"]').nth(1);
    await operatorSelect.click();
    await this.page.getByRole('option', { name: operator }).click();

    // Enter value
    const valueInput = this.page.locator('input[placeholder*="value"], input').last();
    await valueInput.fill(value);

    // Apply filter
    const applyButton = this.page.getByRole('button', { name: /apply|search/i });
    await applyButton.click();
    await this.waitForLoad();
  }

  async goToPage(pageNumber: number): Promise<void> {
    const pageButton = this.page.getByRole('button', { name: String(pageNumber) });
    if (await pageButton.isVisible()) {
      await pageButton.click();
      await this.waitForLoad();
    }
  }

  async goToNextPage(): Promise<void> {
    if (await this.paginationNext.isEnabled()) {
      await this.paginationNext.click();
      await this.waitForLoad();
    }
  }

  async goToPrevPage(): Promise<void> {
    if (await this.paginationPrev.isEnabled()) {
      await this.paginationPrev.click();
      await this.waitForLoad();
    }
  }

  // Rich text editor methods
  async fillRichTextField(fieldName: string, content: string): Promise<void> {
    const editor = this.page.locator(`.ProseMirror, [data-field="${fieldName}"] .tiptap`).first();
    await editor.click();
    await editor.fill(content);
  }

  async applyRichTextFormat(format: 'bold' | 'italic' | 'underline'): Promise<void> {
    const shortcuts: Record<string, string> = {
      bold: 'Control+b',
      italic: 'Control+i',
      underline: 'Control+u',
    };
    await this.page.keyboard.press(shortcuts[format]);
  }

  async insertHeading(level: 1 | 2 | 3 | 4 | 5 | 6): Promise<void> {
    // Use toolbar button or slash command
    const headingButton = this.page.getByRole('button', { name: new RegExp(`heading.*${level}|h${level}`, 'i') });
    if (await headingButton.isVisible()) {
      await headingButton.click();
    } else {
      // Try slash command
      await this.page.keyboard.type(`/heading${level}`);
      await this.page.keyboard.press('Enter');
    }
  }

  async insertList(type: 'bullet' | 'ordered'): Promise<void> {
    const listButton = this.page.getByRole('button', { name: new RegExp(type === 'bullet' ? 'bullet|unordered' : 'ordered|number', 'i') });
    if (await listButton.isVisible()) {
      await listButton.click();
    }
  }

  async insertLink(url: string, text?: string): Promise<void> {
    // Select text if provided
    if (text) {
      await this.page.keyboard.type(text);
      await this.page.keyboard.press('Shift+Home');
    }

    // Open link dialog
    const linkButton = this.page.getByRole('button', { name: /link/i });
    await linkButton.click();

    // Fill URL
    const urlInput = this.page.locator('input[placeholder*="url"], input[type="url"]').first();
    await urlInput.fill(url);

    // Confirm
    const confirmButton = this.page.getByRole('button', { name: /confirm|insert|ok/i });
    await confirmButton.click();
  }
}
