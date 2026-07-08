import { type Page, type Locator, expect } from '@playwright/test';
import { BasePage } from './base.page';
import * as path from 'path';

export class FilesPage extends BasePage {
  readonly fileGrid: Locator;
  readonly fileList: Locator;
  readonly uploadArea: Locator;
  readonly searchInput: Locator;
  readonly viewModeToggle: Locator;
  readonly fileTypeFilter: Locator;
  readonly deleteSelectedButton: Locator;
  readonly paginationNext: Locator;
  readonly paginationPrev: Locator;

  constructor(page: Page) {
    super(page);
    this.fileGrid = page.locator('.grid, [data-testid="file-grid"]');
    this.fileList = page.locator('table, [data-testid="file-list"]');
    this.uploadArea = page.locator('[data-testid="file-upload"], .dropzone, input[type="file"]').first();
    // Scope to the media search box: with 10+ schemas the sidebar renders a
    // "Search schemas..." cmdk combobox, so a loose /search/i placeholder is
    // ambiguous under strict mode. The media library input reads "Search for
    // media...".
    this.searchInput = page.getByPlaceholder(/search for media/i);
    this.viewModeToggle = page.getByRole('button', { name: /grid|list/i });
    this.fileTypeFilter = page.getByRole('combobox').filter({ hasText: /all|image|video|audio|document/i });
    this.deleteSelectedButton = page.getByRole('button', { name: /delete.*file/i });
    this.paginationNext = page.getByRole('button', { name: /next/i });
    this.paginationPrev = page.getByRole('button', { name: /prev/i });
  }

  get url(): string {
    return '/dash/files';
  }

  async getFileItems(): Promise<Locator> {
    // Files are shown in grid or list format
    return this.page.locator('[data-file-id], .file-item, [role="gridcell"]');
  }

  async getFileCount(): Promise<number> {
    const items = await this.getFileItems();
    return items.count();
  }

  async clickFile(name: string): Promise<void> {
    await this.page.getByText(name, { exact: false }).first().click();
  }

  async uploadFile(filePath: string): Promise<void> {
    const fileInput = this.page.locator('input[type="file"]');
    await fileInput.setInputFiles(filePath);
    // Wait for upload to complete
    await this.page.waitForTimeout(1000);
  }

  async uploadFiles(filePaths: string[]): Promise<void> {
    const fileInput = this.page.locator('input[type="file"]');
    await fileInput.setInputFiles(filePaths);
    // Wait for uploads to complete
    await this.page.waitForTimeout(2000);
  }

  async createFolder(name: string): Promise<void> {
    // Look for create folder button or use upload folder functionality
    const createFolderBtn = this.page.getByRole('button', { name: /new folder|create folder/i });
    if (await createFolderBtn.isVisible()) {
      await createFolderBtn.click();
      await this.page.getByPlaceholder(/folder name/i).fill(name);
      await this.page.getByRole('button', { name: /create|save/i }).click();
    }
  }

  async navigateToFolder(name: string): Promise<void> {
    await this.page.getByText(name).dblclick();
    await this.waitForLoad();
  }

  async selectFile(name: string): Promise<void> {
    const fileItem = this.page.locator(`[title="${name}"], [aria-label="${name}"]`).first();
    if (await fileItem.isVisible()) {
      await fileItem.click();
    } else {
      await this.page.getByText(name, { exact: false }).first().click();
    }
  }

  async selectMultipleFiles(names: string[]): Promise<void> {
    for (const name of names) {
      await this.page.keyboard.down('Control');
      await this.selectFile(name);
      await this.page.keyboard.up('Control');
    }
  }

  async deleteFile(name: string): Promise<void> {
    await this.selectFile(name);
    // Wait for selection to register
    await this.page.waitForTimeout(300);
    // Click delete button in sidebar or toolbar
    const deleteBtn = this.page.getByRole('button', { name: /delete/i });
    if (await deleteBtn.isVisible()) {
      await deleteBtn.click();
      // Confirm deletion
      const confirmBtn = this.page.getByRole('button', { name: /confirm|ok|yes/i });
      if (await confirmBtn.isVisible()) {
        await confirmBtn.click();
      }
    }
  }

  async deleteSelectedFiles(): Promise<void> {
    await this.deleteSelectedButton.click();
    // Confirm in the browser dialog
    this.page.on('dialog', async (dialog) => {
      await dialog.accept();
    });
  }

  async searchFiles(query: string): Promise<void> {
    await this.searchInput.fill(query);
    await this.page.waitForTimeout(500); // debounce
  }

  async setViewMode(mode: 'grid' | 'list'): Promise<void> {
    const button = this.page.getByRole('button', { name: new RegExp(mode, 'i') });
    await button.click();
  }

  async filterByType(type: 'all' | 'image' | 'video' | 'audio' | 'document'): Promise<void> {
    await this.fileTypeFilter.click();
    await this.page.getByRole('option', { name: new RegExp(type, 'i') }).click();
  }

  async expectFileInList(name: string): Promise<void> {
    await expect(this.page.getByText(name, { exact: false }).first()).toBeVisible();
  }

  async expectFileNotInList(name: string): Promise<void> {
    await expect(this.page.getByText(name)).not.toBeVisible();
  }

  async getFileDetails(name: string): Promise<{ name: string; type?: string; size?: string }> {
    await this.selectFile(name);
    // Details appear in sidebar
    const sidebar = this.page.locator('[data-testid="file-details"], .file-details, aside');
    const fileName = await sidebar.locator('h3, [data-testid="file-name"]').textContent();
    const fileType = await sidebar.locator('[data-testid="file-type"], .file-type').textContent().catch(() => undefined);
    const fileSize = await sidebar.locator('[data-testid="file-size"], .file-size').textContent().catch(() => undefined);

    return {
      name: fileName || name,
      type: fileType || undefined,
      size: fileSize || undefined,
    };
  }
}
