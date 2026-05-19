import { Page, expect } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * Page Object for the unitQ login page at https://qa.monitor.unitq.com/login
 *
 * Two-step flow:
 *   Step 1 — Enter email → click "Next"
 *   Step 2 — Enter password → click "Sign In"
 *
 * ⚠️  Selectors marked TODO — update once you paste the live HTML.
 */
export class LoginPage extends BasePage {

  readonly LOGIN_URL = 'https://qa.monitor.unitq.com/login';

  // ── Step 1: Email + Next ──────────────────────────────────────────────────
  // TODO: replace with exact selectors from DevTools
  private emailInput = this.page.locator('input[id="idp-discovery-username"], input[name="username"], input[placeholder*="mail" i]');
  private nextButton = this.page.locator('button:has-text("Next"), input[id="idp-discovery-submit"]');

  // ── Step 2: Password + Sign In ────────────────────────────────────────────
  // TODO: replace with exact selectors from DevTools
  private passwordInput = this.page.locator('input[id="okta-signin-password"]');
  private signInButton  = this.page.locator('button:has-text("Sign In"), input[id="okta-signin-submit"]');

  // ── Errors ────────────────────────────────────────────────────────────────
  // Okta renders errors in a role="alert" element with class okta-form-infobox-error
  private errorMessage = this.page.getByRole('alert');

  constructor(page: Page) {
    super(page);
  }

  // ── Navigation ────────────────────────────────────────────────────────────

  async gotoSignIn() {
    await this.page.goto(this.LOGIN_URL);
    await this.emailInput.waitFor({ state: 'visible', timeout: 15_000 });
  }

  // ── Actions ───────────────────────────────────────────────────────────────

  async fillEmail(email: string) {
    await this.emailInput.fill(email);
    await this.nextButton.click();
  }

  async fillPassword(password: string) {
    await this.passwordInput.waitFor({ state: 'visible', timeout: 10_000 });
    await this.passwordInput.fill(password);
  }

  async clickSignIn() {
    await this.signInButton.click();
  }

  /** Full two-step login: email → Next → password → Sign In → redirect */
  async login(email: string, password: string) {
    await this.fillEmail(email);
    await this.fillPassword(password);
    await this.clickSignIn();

    await this.page.waitForURL(
      (url) => !url.pathname.includes('/login'),
      { timeout: 30_000 },
    );
  }

  // ── Assertions ────────────────────────────────────────────────────────────

  async expectFormError(text?: string) {
    await expect(this.errorMessage).toBeVisible({ timeout: 10_000 });
    if (text) {
      await expect(this.errorMessage).toContainText(text);
    }
  }

  async expectSuccessfulLogin() {
    await expect(this.page).not.toHaveURL(/\/login/, { timeout: 30_000 });
  }
}
