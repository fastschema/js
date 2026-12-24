import { type Page, type Locator } from '@playwright/test';
import { BasePage } from './base.page';

export class FilesPage extends BasePage {
  /** The button of every file that is shown, in the grid and in the list. */
  readonly files: Locator;
  readonly searchInput: Locator;

  constructor(page: Page) {
    super(page);
    this.files = page.getByRole('main').locator('[aria-pressed]').filter({
      hasText: /\.[a-z0-9]{2,5}/i,
    });
    this.searchInput = page.getByPlaceholder('Search for media...');
  }

  get url(): string {
    return '/dash/files';
  }

  async uploadFiles(filePaths: string[]): Promise<void> {
    await this.page.locator('input[type="file"]').setInputFiles(filePaths);
  }
}
