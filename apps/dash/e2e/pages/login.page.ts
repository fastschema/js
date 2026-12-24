import { type Page, type Locator } from '@playwright/test';
import { BasePage } from './base.page';

export class LoginPage extends BasePage {
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;
  readonly errorMessage: Locator;

  constructor(page: Page) {
    super(page);
    // Login form uses "Email" label with input name "login"
    this.usernameInput = page.locator('input[name="login"]');
    this.passwordInput = page.locator('input[name="password"]');
    this.loginButton = page.getByRole('button', { name: /login/i });
    this.errorMessage = page.locator('[role="alert"], .error-message');
  }

  get url(): string {
    return '/dash/login';
  }

  async login(username: string, password: string): Promise<void> {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }

  async loginAndWait(username: string, password: string): Promise<void> {
    await this.login(username, password);
    await this.page.waitForURL((url) => !url.pathname.includes('/login'));
  }

  async expectError(): Promise<Locator> {
    await this.errorMessage.waitFor({ state: 'visible' });
    return this.errorMessage;
  }
}
