import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * Page Object for the Alerts list page in unitQ Monitor.
 *
 * URL: https://qa.monitor.unitq.com/alerts (typical path — confirm in DevTools)
 *
 * ⚠️  Selectors marked TODO need confirmation from the live DOM.
 *     Semantic selectors (getByRole, getByText) are used where possible
 *     so the tests remain stable even if class names change.
 */
export class AlertsPage extends BasePage {

  // ── Left nav ──────────────────────────────────────────────────────────────
  // The Alerts nav anchor in the sidebar: <a href="/alerts/v2">…<span>Alerts</span></a>
  readonly navAlerts = this.page.locator('a[href="/alerts/v2"]').first();

  // ── Table ─────────────────────────────────────────────────────────────────
  // Angular Material table:
  //   <tr> with <td role="cell" class="mat-cell cdk-cell cdk-column-<key>">
  //   <th role="columnheader" class="cdk-header-cell cdk-column-<key>">
  // Each column has a stable .cdk-column-<key> class — best for reliable selectors.
  readonly alertsTable  = this.page.getByRole('table');
  readonly tableHeaders = this.alertsTable.getByRole('columnheader');

  // Data rows: <tr> containing data cells (excludes the header <tr> which has <th>).
  readonly tableRows    = this.page.locator('tr:has(td[role="cell"])');

  // Column-specific cell locators (per-row use: rowCheckbox(rowIndex))
  cellAt(rowIndex: number, columnKey: string) {
    return this.tableRows.nth(rowIndex).locator(`td.cdk-column-${columnKey}`);
  }

  // Row checkbox: only in DATA rows (excludes the header select-all checkbox)
  readonly rowCheckboxes = this.tableRows.locator('td.cdk-column-select mat-checkbox');
  // Header "select all" checkbox lives in <th class="cdk-column-select">
  readonly selectAllCheckbox = this.alertsTable.locator('th.cdk-column-select mat-checkbox');

  // ── Search ────────────────────────────────────────────────────────────────
  // TODO: confirm placeholder / aria-label
  readonly searchInput = this.page.getByPlaceholder(/search/i);

  // ── Bulk actions ──────────────────────────────────────────────────────────
  // After row selection the app shows a status bar with an <a mat-button> for
  // Delete (not a <button>!), inside section.alert-actions.
  // Real DOM: <section class="uq-app-status-bar-container">
  //             <section class="selection-actions">×  N selected</section>
  //             <section class="alert-actions"><a mat-button>Delete</a></section>
  //           </section>
  readonly deleteButton      = this.page.locator('section.alert-actions a').filter({ hasText: /delete/i });
  readonly bulkActionToolbar = this.page.locator('section.alert-actions');

  // ── Tabs (Alerts | History | Configurations) ──────────────────────────────
  // The page renders them as plain clickable text, not role="tab"
  readonly tabAlerts          = this.page.getByText('Alerts', { exact: true }).last();
  readonly tabHistory         = this.page.getByText('History', { exact: true });
  readonly tabConfigurations  = this.page.getByText('Configurations', { exact: true });

  // ── Top-level buttons ─────────────────────────────────────────────────────
  // Top-right primary button. Empty-state button has slightly different text ("Create Configuration").
  readonly createConfigurationButton = this.page.getByRole('button', { name: /create.*configuration/i }).first();
  // Share button is icon-only (uq-clipboard-button); no text "Share" in the DOM
  readonly shareButton               = this.page.locator('button.uq-clipboard-button');

  // ── Empty state ───────────────────────────────────────────────────────────
  readonly emptyStateHeading = this.page.getByText(/catch issues early with alerts/i);

  // Expected column labels per the spec
  readonly EXPECTED_COLUMNS = [
    'Status',
    'Name',
    'Type',
    'Configuration',
    'Notification',
    'Start Time',
  ];

  // Sortable column labels (subset of EXPECTED_COLUMNS)
  readonly SORTABLE_COLUMNS = [
    'Status',
    'Name',
    'Type',
    'Configuration',
    'Start Time',
  ];

  constructor(page: Page) {
    super(page);
  }

  // ── Navigation ────────────────────────────────────────────────────────────

  async gotoFromNav() {
    await this.navAlerts.click({ force: true });
    await this.waitForPageReady();
  }

  async goto() {
    await this.page.goto('/alerts/v2');
    await this.waitForPageReady();
  }

  /**
   * Wait for the Alerts page to be ready, meaning either:
   *   - at least one DATA ROW has rendered (rows arrive after an API call), OR
   *   - the empty-state heading is shown ("Catch issues early with alerts.")
   *
   * Waiting only for the table element isn't enough — Angular Material renders
   * the table shell + headers immediately, then fetches rows asynchronously.
   */
  async waitForPageReady() {
    const firstRow  = this.tableRows.first();
    const emptyText = this.page.getByText(/catch issues early/i);
    await firstRow.or(emptyText).first().waitFor({ state: 'visible', timeout: 20_000 });
  }

  // ── Helpers ───────────────────────────────────────────────────────────────

  /** Return the visible column header labels in order */
  async getColumnLabels(): Promise<string[]> {
    return this.tableHeaders.allInnerTexts();
  }

  /** Click a column header to sort by it */
  async sortByColumn(label: string) {
    await this.tableHeaders.filter({ hasText: label }).click();
  }

  /** Check whether a column header is sortable (has a sort indicator) */
  async isColumnSortable(label: string): Promise<boolean> {
    const header = this.tableHeaders.filter({ hasText: label });
    const ariaSort = await header.getAttribute('aria-sort');
    return ariaSort !== null;
  }

  async search(text: string) {
    await this.searchInput.fill(text);
    // Most search inputs filter on debounce — give the UI a moment to react
    await this.page.waitForTimeout(500);
  }

  async selectRowByIndex(index: number) {
    // <mat-checkbox> wraps a hidden <input>; click the wrapper so Angular
    // Material handles the state transition properly.
    await this.rowCheckboxes.nth(index).click();
  }

  /** Returns whether the row at `index` is currently checked */
  async isRowChecked(index: number): Promise<boolean> {
    // Angular Material adds `mat-checkbox-checked` when the box is on.
    const cls = await this.rowCheckboxes.nth(index).getAttribute('class') ?? '';
    return cls.includes('mat-checkbox-checked');
  }

  async clickConfigurationCellByRow(index: number): Promise<Locator> {
    // The Configuration column is the 4th in our spec; adjust if column order differs
    const configCell = this.tableRows.nth(index).locator('td').nth(3);
    await configCell.click();
    return configCell;
  }

  /**
   * Get the row matching an alert name (assumes "Name" is in the table).
   * Used by tests to find a specific alert.
   */
  rowByAlertName(name: string): Locator {
    return this.tableRows.filter({ hasText: name });
  }
}
