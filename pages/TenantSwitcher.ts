import { Page, expect } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * Page Object for the Tenant Switcher in the unitQ sidebar.
 *
 * Current tenant chip:
 *   <uq-tenant-select>
 *     <section class="mat-menu-trigger current-tenant-container" aria-haspopup="menu">
 *       <div class="tenant-name">Udemy</div>
 *       <mat-icon>expand_more</mat-icon>
 *     </section>
 *     <mat-menu>…</mat-menu>
 *   </uq-tenant-select>
 *
 * Opened menu contains:
 *   <input data-testid="filter-input" placeholder="Search...">  ← type + press Enter
 *   <button|menuitem>Udemy</button>                            ← matching option
 */
export class TenantSwitcher extends BasePage {

  constructor(page: Page) {
    super(page);
  }

  // The clickable chip showing the current tenant name + chevron
  readonly trigger = this.page.locator('uq-tenant-select .current-tenant-container');

  // Current tenant name text
  readonly tenantNameLabel = this.page.locator('uq-tenant-select .tenant-name');

  // The opened Angular Material menu panel
  readonly menu = this.page.locator('.mat-menu-panel, [role="menu"]').first();

  // Search input inside the menu (verified: data-testid="filter-input")
  readonly searchInput = this.page.locator('[data-testid="filter-input"]');

  // ── Actions ───────────────────────────────────────────────────────────────

  async open() {
    // The sidebar can be `.collapsed` in headless mode, which hides the chip via
    // display:none. Playwright's force-click still requires the element to be
    // visible, so we dispatch a real click event via JS — this bypasses
    // CSS-based visibility checks.
    await this.trigger.evaluate((el: HTMLElement) => el.click());
    await this.menu.waitFor({ state: 'visible', timeout: 5_000 });
  }

  /** Read current tenant via DOM textContent so it works even when hidden */
  async getCurrentTenant(): Promise<string> {
    const text = await this.tenantNameLabel.evaluate(
      (el) => el.textContent?.trim() ?? '',
      undefined,
      { timeout: 5_000 } as any,
    ).catch(() => '');
    return text;
  }

  /**
   * Switch to a tenant by name. Returns early if already on it.
   *
   * Flow:
   *   1. Click chip → menu opens (CDK overlay)
   *   2. Type name into [data-testid="filter-input"]
   *   3. Press Enter to trigger the in-menu filter
   *   4. Click the matching option in the overlay
   *   5. Wait for the chip text to reflect the new tenant
   */
  async selectTenant(name: string) {
    const current = await this.getCurrentTenant();
    if (current.toLowerCase() === name.toLowerCase()) {
      return;
    }

    await this.open();

    await this.searchInput.waitFor({ state: 'visible', timeout: 5_000 });
    await this.searchInput.fill(name);

    // Wait briefly for the live filter to narrow the list. Avoid Enter — it
    // can submit/close the menu in some Angular Material configurations.
    await this.page.waitForTimeout(500);

    // Options live in the CDK overlay panel. Match anything visible whose
    // exact text equals the tenant name.
    const option = this.page
      .locator('.cdk-overlay-pane, .mat-menu-panel, [role="menu"]')
      .getByText(new RegExp(`^\\s*${name}\\s*$`, 'i'))
      .first();

    // Use JS click so CSS visibility quirks don't block us inside the overlay.
    await option.evaluate((el: HTMLElement) => el.click());
    await expect(this.tenantNameLabel).toContainText(new RegExp(name, 'i'), { timeout: 10_000 });
  }
}
