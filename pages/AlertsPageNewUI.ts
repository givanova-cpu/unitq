import { Page, Locator } from '@playwright/test';
import { BasePage } from './BasePage';

const NEW_UI_BASE = 'https://dev.app.unitq.com';

/**
 * Page Object for the Alerts list page in the new beta UI.
 *
 * URL: https://beta.app.unitq.com/#/alerts
 *
 * The new UI is NOT Angular Material — it uses custom components and an
 * accessibility-first DOM. So selectors here are role/label based rather
 * than relying on .cdk-column-* / mat-checkbox classes from the old UI.
 *
 * Differences from the old UI verified live:
 *   - There is an extra "Method" column between Type and Configuration
 *   - Sortable columns render as <button>; non-sortable ones as plain text
 *   - Rows are <div> containers labeled "Open alert" (not <tr>)
 *   - Clicking the Configuration cell navigates to /#/alerts/edit/{id} —
 *     it does NOT open the ConfigurationDetailsModal that exists in the
 *     legacy UI
 *   - Row checkboxes use aria-label "Select <name>"; header is "Select all"
 *   - Share button is labeled "Share this view"
 */
export class AlertsPageNewUI extends BasePage {

  // ── Left nav ──────────────────────────────────────────────────────────────
  readonly navAlerts = this.page.locator('a[href="#/alerts"]').first();

  // ── Headers ───────────────────────────────────────────────────────────────
  // Sortable headers are <button> elements whose accessible name comes from a
  // nested <span>. We locate each by the button-with-text pattern.
  readonly headerStatus        = this.page.getByRole('button', { name: 'Status', exact: true });
  readonly headerName          = this.page.getByRole('button', { name: 'Name', exact: true });
  readonly headerType          = this.page.getByRole('button', { name: 'Type', exact: true });
  readonly headerConfiguration = this.page.getByRole('button', { name: 'Configuration', exact: true });
  readonly headerStartTime     = this.page.getByRole('button', { name: 'Start Time', exact: true });

  // Non-sortable headers are plain text nodes (not buttons)
  readonly headerMethod       = this.page.getByText('Method', { exact: true }).first();
  readonly headerNotification = this.page.getByText('Notification', { exact: true }).first();

  // ── Rows ──────────────────────────────────────────────────────────────────
  // Each data row exposes a row checkbox like aria-label="Select <name>"
  // (the header's "Select all" is excluded). The row container is the
  // checkbox's ancestor row — we step up via xpath.
  readonly rowCheckboxes = this.page.locator(
    'input[type="checkbox"][aria-label^="Select "]:not([aria-label="Select all"])'
  );
  readonly selectAllCheckbox = this.page.getByRole('checkbox', { name: 'Select all' });

  readonly tableRows = this.page.locator(
    '[aria-label="Open alert"], [role="row"]:has(input[type="checkbox"][aria-label^="Select "])'
  );

  // ── Search ────────────────────────────────────────────────────────────────
  readonly searchInput = this.page.getByPlaceholder(/search alert name/i);

  // ── Bulk actions ──────────────────────────────────────────────────────────
  readonly deleteButton      = this.page.getByRole('button', { name: /delete/i });
  readonly bulkActionToolbar = this.page.locator('[data-testid="bulk-actions"], [class*="bulk" i]');

  // ── Tabs (Alerts | History | Configurations) ──────────────────────────────
  // In the new UI these are plain generic elements; locate by exact text.
  readonly tabAlerts         = this.page.getByText('Alerts', { exact: true });
  readonly tabHistory        = this.page.getByText('History', { exact: true });
  readonly tabConfigurations = this.page.getByText('Configurations', { exact: true });

  // ── Top-level buttons ─────────────────────────────────────────────────────
  readonly createConfigurationButton = this.page.getByRole('button', { name: /create.*alert.*configuration/i });
  readonly shareButton               = this.page.getByRole('button', { name: /share/i }).first();

  // ── Empty state ───────────────────────────────────────────────────────────
  readonly emptyStateHeading = this.page.getByText(/catch issues early with alerts/i);

  // Expected columns for the new UI (Method is new vs the legacy UI)
  readonly EXPECTED_COLUMNS = [
    'Status',
    'Name',
    'Type',
    'Method',
    'Configuration',
    'Notification',
    'Start Time',
  ];

  // Sortable columns (Method and Notification render as plain text, not buttons)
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
    await this.page.goto(`${NEW_UI_BASE}/#/alerts`);
    await this.waitForPageReady();
  }

  async waitForPageReady() {
    const firstRow  = this.tableRows.first();
    const emptyText = this.emptyStateHeading;
    await firstRow.or(emptyText).first().waitFor({ state: 'visible', timeout: 20_000 });
  }

  // ── Helpers ───────────────────────────────────────────────────────────────

  /** Locator for a sortable column header by its label */
  sortableHeader(label: string): Locator {
    return this.page.getByRole('button', { name: label, exact: true });
  }

  /** Returns the list of visible column labels in order */
  async getColumnLabels(): Promise<string[]> {
    const labels: string[] = [];
    for (const col of this.EXPECTED_COLUMNS) {
      const sortable = this.sortableHeader(col);
      const plain    = this.page.getByText(col, { exact: true }).first();
      if (await sortable.count()) labels.push(col);
      else if (await plain.isVisible().catch(() => false)) labels.push(col);
    }
    return labels;
  }

  /** Click a column header to sort */
  async sortByColumn(label: string) {
    await this.sortableHeader(label).click();
  }

  /** A column is "sortable" iff its header is rendered as a <button> */
  async isColumnSortable(label: string): Promise<boolean> {
    return (await this.sortableHeader(label).count()) > 0;
  }

  /**
   * The new UI doesn't expose `aria-sort` on the sortable button itself.
   * Read the button's full descendant state instead — sort direction is
   * usually conveyed by an icon class or an inner aria-label.
   */
  async getSortIndicator(label: string): Promise<string | null> {
    const header = this.sortableHeader(label);
    return header.getAttribute('aria-sort')
        ?? header.evaluate((el: HTMLElement) => el.getAttribute('data-sort')
                                              ?? el.querySelector('[aria-label*="sort" i]')?.getAttribute('aria-label')
                                              ?? null);
  }

  async search(text: string) {
    await this.searchInput.fill(text);
    await this.page.waitForTimeout(500);
  }

  async selectRowByIndex(index: number) {
    await this.rowCheckboxes.nth(index).click();
  }

  async isRowChecked(index: number): Promise<boolean> {
    return this.rowCheckboxes.nth(index).isChecked();
  }

  /** Link inside a row that opens the underlying configuration's edit page */
  openConfigurationLinkAt(index: number): Locator {
    return this.tableRows.nth(index).getByRole('link', { name: /open configuration/i });
  }

  rowByAlertName(name: string): Locator {
    return this.tableRows.filter({ hasText: name });
  }
}
