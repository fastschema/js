import { type Page, type Locator, expect } from '@playwright/test';
import { BasePage } from './base.page';

export interface RoleFormData {
  name: string;
  description?: string;
  root?: boolean;
  permissions?: string[];
}

export class RolesPage extends BasePage {
  readonly roleList: Locator;
  readonly createButton: Locator;

  // Form elements
  readonly nameInput: Locator;
  readonly descriptionInput: Locator;
  readonly rootSwitch: Locator;
  readonly submitButton: Locator;
  readonly addPermissionButton: Locator;
  readonly permissionSearch: Locator;

  constructor(page: Page) {
    super(page);
    this.roleList = page.locator('[data-slot="table"], [data-testid="role-list"], .role-list, table');
    this.createButton = page.getByRole('link', { name: /create/i });

    // Form fields
    this.nameInput = page.locator('input[name="name"]');
    this.descriptionInput = page.locator('textarea[name="description"]');
    this.rootSwitch = page.locator('button[role="switch"][id="root"]');
    // The save button moved into the sticky page header and lost the entity
    // name from its label.
    this.submitButton = page
      .locator('header[data-slot="page-header"]')
      .getByRole('button', { name: /^(create|update)$/i });
    this.addPermissionButton = page.locator('button').filter({ has: page.locator('svg.lucide-plus-circle') });
    this.permissionSearch = page.locator('input[name="search_assigned_permissions"]');
  }

  get url(): string {
    return '/dash/roles';
  }

  async clickRole(name: string): Promise<void> {
    await this.page.getByRole('link', { name: name }).first().click();
  }

  async goToCreate(): Promise<void> {
    await this.createButton.click();
    await this.page.waitForURL(/\/roles\/create/);
  }

  async createRole(data: RoleFormData): Promise<void> {
    await this.nameInput.fill(data.name);

    if (data.description) {
      await this.descriptionInput.fill(data.description);
    }

    if (data.root) {
      await this.rootSwitch.click();
    }

    if (data.permissions && data.permissions.length > 0) {
      for (const permission of data.permissions) {
        await this.addPermission(permission);
      }
    }

    await this.submitButton.click();
  }

  async addPermission(resource: string): Promise<void> {
    await this.addPermissionButton.click();
    // Wait for resource picker modal/popover
    await this.page.waitForTimeout(300);
    // Search and select resource
    const searchInput = this.page.getByPlaceholder(/search/i).last();
    if (await searchInput.isVisible()) {
      await searchInput.fill(resource);
    }
    await this.page.getByText(resource, { exact: false }).first().click();
  }

  async openRoleMenu(name: string): Promise<void> {
    const row = this.page.locator('[data-slot="table-row"]').filter({ hasText: name });
    await row.getByRole('button', { name: /open menu/i }).click();
  }

  async expectRoleInList(name: string): Promise<void> {
    await expect(this.page.getByRole('link', { name: name }).first()).toBeVisible();
  }
}
