import { Page, expect } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * Page Object for the "Configuration Details" modal.
 *
 * Opens when a user clicks the config name link in an Alerts row.
 *
 * Real DOM (confirmed from live page):
 *   <mat-dialog-container role="dialog">
 *     <section mat-dialog-title>
 *       <span>Configuration: ...</span>
 *       <button mat-icon-button mat-dialog-close>×</button>   ← X close
 *     </section>
 *     <section mat-dialog-content>
 *       <uq-alert-config-details>
 *         <section class="details-section">Alert Type: Threshold</section>
 *         <section class="details-section">Collection Type: Category</section>
 *         <section class="details-section"><uq-alert-strategy-details>
 *           <section class="strategy-container">
 *             Time Period / threshold-block elements
 *           </section>
 *         </uq-alert-strategy-details></section>
 *       </uq-alert-config-details>
 *     </section>
 *     <section mat-dialog-actions>
 *       <button mat-dialog-close>Edit Configuration</button>
 *       <button mat-dialog-close primary>Close</button>    ← text Close button
 *     </section>
 *   </mat-dialog-container>
 *
 * Note: extends BasePage so `this.page` is set via super() BEFORE the class
 * field initializers run (avoids "Cannot read properties of undefined" crash).
 */
export class ConfigurationDetailsModal extends BasePage {

  constructor(page: Page) {
    super(page);
  }

  // ── Modal container ───────────────────────────────────────────────────────
  readonly modal = this.page.locator('mat-dialog-container[role="dialog"]');

  // ── Static fields (always present when modal is open) ─────────────────────
  // Title span: "Configuration: <name>"
  readonly configName = this.modal.locator('[mat-dialog-title] span, .mdc-dialog__title span').first();

  // Details sections that contain "Alert Type:" / "Collection Type:"
  readonly alertType      = this.modal.locator('.details-section').filter({ hasText: /alert type/i }).first();
  readonly collectionType = this.modal.locator('.details-section').filter({ hasText: /collection type/i }).first();

  // ── Action buttons ────────────────────────────────────────────────────────
  // "Edit Configuration" button in the dialog footer
  readonly editConfigurationButton = this.modal.getByRole('button', { name: /edit configuration/i });

  // "Close" text button in the dialog footer (scoped to actions section to avoid
  // the X icon button in the title, whose mat-icon text is also "close")
  readonly closeButton = this.modal.locator('[mat-dialog-actions]').getByRole('button', { name: /^close$/i });

  // ── Helpers ───────────────────────────────────────────────────────────────

  async waitForOpen() {
    await expect(this.modal).toBeVisible({ timeout: 10_000 });
  }

  async close() {
    await this.closeButton.click();
    await expect(this.modal).toBeHidden({ timeout: 5_000 });
  }

  async clickEditConfiguration() {
    await this.editConfigurationButton.click();
  }

  /**
   * Return the alert type shown in the modal ("anomaly", "threshold", or "other").
   * Reads the details-section that contains "Alert Type:" label.
   */
  async getAlertType(): Promise<'anomaly' | 'threshold' | 'other'> {
    const text = (await this.alertType.innerText()).toLowerCase();
    if (text.includes('anomaly'))   return 'anomaly';
    if (text.includes('threshold')) return 'threshold';
    return 'other';
  }

  /**
   * Assert the correct conditional fields are visible for the given alert type.
   *
   * threshold: shows a strategy-container with threshold blocks (Critical/Warning/OK volumes)
   * anomaly:   shows a strategy-container with sensitivity/anomaly-specific fields
   */
  async expectFieldsForType(type: 'anomaly' | 'threshold') {
    // Both types always show a strategy/details section
    const strategySection = this.modal.locator('.strategy-container, uq-alert-strategy-details');
    await expect(strategySection.first()).toBeVisible();

    if (type === 'threshold') {
      // Threshold alerts show at least one threshold-block (Critical / Warning / OK)
      await expect(this.modal.locator('.threshold-block').first()).toBeVisible();
    }
    // anomaly: just verifying the strategy section renders is sufficient
    // (exact fields depend on server-side config; avoid brittle hard-coded checks)
  }
}
