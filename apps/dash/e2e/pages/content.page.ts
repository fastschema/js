import { type Page, type Locator } from '@playwright/test';
import { BasePage } from './base.page';

export class ContentPage extends BasePage {
  readonly rows: Locator;
  readonly createButton: Locator;
  readonly saveButton: Locator;
  readonly filterButton: Locator;
  readonly paginationNext: Locator;
  readonly paginationPrev: Locator;

  constructor(page: Page) {
    super(page);
    this.rows = page.getByRole('main').locator('[data-slot="table-row"]');
    this.createButton = page.getByRole('link', { name: /create/i });
    this.saveButton = page.getByRole('button', { name: /create|update|save/i });
    this.filterButton = page
      .getByRole('main')
      .getByRole('button', { name: 'Filter', exact: true });
    this.paginationNext = page.getByRole('button', { name: 'Go to next page' });
    this.paginationPrev = page.getByRole('button', { name: 'Go to previous page' });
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

  /** Opens the record of the first row through its id link. */
  async openFirstRecord(): Promise<void> {
    await this.rows.first().getByRole('link').first().click();
    await this.page.waitForURL(/\/edit\?id=/);
    await this.waitForLoad();
  }
}
