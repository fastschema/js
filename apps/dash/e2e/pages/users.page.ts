import { type Page, type Locator, expect } from '@playwright/test';
import { BasePage } from './base.page';

export interface UserFormData {
  username: string;
  email: string;
  password: string;
  passwordConfirmation?: string;
  firstName?: string;
  lastName?: string;
  active?: boolean;
  roles?: string[];
}

export class UsersPage extends BasePage {
  readonly userList: Locator;
  readonly createButton: Locator;
  readonly searchInput: Locator;

  // Form elements
  readonly usernameInput: Locator;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly passwordConfirmInput: Locator;
  readonly firstNameInput: Locator;
  readonly lastNameInput: Locator;
  readonly activeSwitch: Locator;
  readonly submitButton: Locator;
  readonly saveButton: Locator;

  constructor(page: Page) {
    super(page);
    this.userList = page.locator('[data-slot="table"], [data-testid="user-list"], .user-list, table');
    this.createButton = page.getByRole('link', { name: /create/i });
    this.searchInput = page.getByPlaceholder(/search/i);

    // Form fields
    this.usernameInput = page.locator('input[name="username"]');
    this.emailInput = page.locator('input[name="email"]');
    this.passwordInput = page.locator('input[name="password"]');
    this.passwordConfirmInput = page.locator('input[name="password_confirmation"]');
    this.firstNameInput = page.locator('input[name="first_name"]');
    this.lastNameInput = page.locator('input[name="last_name"]');
    this.activeSwitch = page.locator('button[role="switch"][id="active"], [data-slot="switch"]').first();
    // The save button moved into the sticky page header and lost the entity
    // name from its label.
    this.submitButton = page
      .locator('header[data-slot="page-header"]')
      .getByRole('button', { name: /^(create|update)$/i });
    this.saveButton = page.getByRole('button', { name: /save|create|update/i });
  }

  get url(): string {
    return '/dash/users';
  }

  async getUserRows(): Promise<Locator> {
    return this.userList.locator('[data-slot="table-row"], tbody tr');
  }

  async clickUser(username: string): Promise<void> {
    await this.page.getByRole('link', { name: username }).first().click();
  }

  async goToCreate(): Promise<void> {
    await this.createButton.click();
    await this.page.waitForURL(/\/users\/create/);
  }

  async createUser(data: UserFormData): Promise<void> {
    await this.usernameInput.fill(data.username);
    await this.emailInput.fill(data.email);
    await this.passwordInput.fill(data.password);
    await this.passwordConfirmInput.fill(data.passwordConfirmation || data.password);

    if (data.firstName) {
      await this.firstNameInput.fill(data.firstName);
    }
    if (data.lastName) {
      await this.lastNameInput.fill(data.lastName);
    }

    await this.submitButton.click();
  }

  async editUser(id: number): Promise<void> {
    await this.page.goto(`/dash/users/edit?id=${id}`);
    await this.waitForLoad();
  }

  async deleteUser(id: number): Promise<void> {
    // Click on the row's action menu
    const row = this.page.locator(`table tbody tr`).filter({ hasText: String(id) });
    await row.getByRole('button', { name: /open menu/i }).click();
    await this.page.getByRole('menuitem', { name: /delete/i }).click();
    // Confirm deletion in the popup
    await this.page.getByRole('button', { name: /confirm|yes|delete/i }).click();
  }

  async openUserMenu(username: string): Promise<void> {
    const row = this.page.locator('[data-slot="table-row"]').filter({ hasText: username });
    await row.getByRole('button', { name: /open menu/i }).click();
  }

  async assignRole(userId: number, role: string): Promise<void> {
    await this.editUser(userId);
    // Click on roles field to open picker
    const rolesSection = this.page.locator('text=Access & Roles').locator('..').locator('..');
    await rolesSection.getByRole('button', { name: /select|add/i }).click();
    await this.page.getByRole('option', { name: role }).click();
    await this.submitButton.click();
  }

  async expectUserInList(username: string): Promise<void> {
    await expect(this.page.getByRole('link', { name: username }).first()).toBeVisible();
  }

  async expectUserNotInList(username: string): Promise<void> {
    await expect(this.page.getByText(username)).not.toBeVisible();
  }
}
