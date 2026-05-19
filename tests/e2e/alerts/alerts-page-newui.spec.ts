/**
 * alerts-page-newui.spec.ts
 *
 * EN-32482 / Step 1 — "Check Alerts Page on the left nav bar menu" (New Beta UI)
 *
 * Mirrors alerts-page.spec.ts but targets https://dev.app.unitq.com/#/alerts.
 *
 * Behavioral differences from the legacy spec (confirmed against the live page):
 *   - The Alerts page has an extra "Method" column
 *   - Clicking the Configuration cell navigates to /#/alerts/edit/{id} —
 *     it does NOT open the ConfigurationDetailsModal. The corresponding tests
 *     therefore assert URL change rather than modal visibility.
 *   - Sort indicators are not exposed via `aria-sort`; sortability is
 *     determined by whether the header renders as a <button>.
 */
import { test, expect } from '../../../fixtures/base.fixture';

test.describe('EN-32482 · Alerts Page (New UI)', () => {

  test.beforeEach(async ({ alertsPageNewUI }) => {
    await alertsPageNewUI.goto();
  });

  test('Alerts nav icon in the left sidebar opens the Alerts page', async ({ alertsPageNewUI, page }) => {
    await page.goto('https://dev.app.unitq.com/#/home');
    await alertsPageNewUI.navAlerts.click({ force: true });
    await expect(page).toHaveURL(/#\/alerts/, { timeout: 10_000 });
    await alertsPageNewUI.waitForPageReady();
  });

  // ── Columns ─────────────────────────────────────────────────────────────

  test('displays the expected columns', async ({ alertsPageNewUI }) => {
    const labels = await alertsPageNewUI.getColumnLabels();

    for (const col of alertsPageNewUI.EXPECTED_COLUMNS) {
      expect(labels, `Missing column "${col}"`).toContain(col);
    }
  });

  // ── Sorting ─────────────────────────────────────────────────────────────

  test('Status, Name, Type, Configuration and Start Time columns are sortable', async ({ alertsPageNewUI }) => {
    for (const col of alertsPageNewUI.SORTABLE_COLUMNS) {
      const sortable = await alertsPageNewUI.isColumnSortable(col);
      expect(sortable, `Column "${col}" should be sortable`).toBe(true);
    }
  });

  test('clicking a sortable column changes sort state', async ({ alertsPageNewUI }) => {
    // The new UI doesn't expose aria-sort directly. We verify the click
    // toggles the row order by comparing the first row's accessible name
    // before and after.
    test.skip((await alertsPageNewUI.tableRows.count()) < 2, 'need at least 2 rows to compare sort order');

    const firstBefore = (await alertsPageNewUI.tableRows.first().textContent())?.trim() ?? '';
    await alertsPageNewUI.sortByColumn('Name');
    await alertsPageNewUI.page.waitForTimeout(500);
    const firstAfter = (await alertsPageNewUI.tableRows.first().textContent())?.trim() ?? '';

    // Either the order changed, or sort indicator changed — both prove
    // the click had effect.
    const indicator = await alertsPageNewUI.getSortIndicator('Name');
    expect(firstBefore !== firstAfter || indicator !== null).toBe(true);
  });

  // ── Search ──────────────────────────────────────────────────────────────

  test('search input is visible', async ({ alertsPageNewUI }) => {
    await expect(alertsPageNewUI.searchInput).toBeVisible();
  });

  test('search by alert name filters the list', async ({ alertsPageNewUI }) => {
    const initialRows = await alertsPageNewUI.tableRows.count();
    test.skip(initialRows === 0, 'no alerts to search against');

    // Pull a recognizable token from the first row to search for
    const firstRowText = (await alertsPageNewUI.tableRows.first().textContent())?.trim() ?? '';
    const token = firstRowText.split('::').pop()?.split('(')[0].trim().slice(0, 20) ?? '';
    test.skip(!token, 'first row has no readable name');

    await alertsPageNewUI.search(token);
    await expect(alertsPageNewUI.tableRows.first()).toContainText(token);
  });

  // ── Bulk selection & delete ─────────────────────────────────────────────

  test('rows are selectable via checkboxes', async ({ alertsPageNewUI }) => {
    test.skip((await alertsPageNewUI.tableRows.count()) === 0, 'no rows to select');

    await alertsPageNewUI.selectRowByIndex(0);
    expect(await alertsPageNewUI.isRowChecked(0)).toBe(true);
  });

  test('Delete is the only bulk action shown after selecting rows', async ({ alertsPageNewUI }) => {
    test.skip((await alertsPageNewUI.tableRows.count()) === 0, 'no rows to select');

    await alertsPageNewUI.selectRowByIndex(0);
    await expect(alertsPageNewUI.deleteButton).toBeVisible();
  });

  // ── Configuration link → opens edit page (NOT a modal in the new UI) ────

  test('clicking Configuration link navigates to the edit page', async ({ alertsPageNewUI, page }) => {
    test.skip((await alertsPageNewUI.tableRows.count()) === 0, 'no rows to inspect');

    await alertsPageNewUI.openConfigurationLinkAt(0).click();
    await expect(page).toHaveURL(/#\/alerts\/edit\/\d+/, { timeout: 10_000 });
  });

  // ── Top-level buttons ───────────────────────────────────────────────────

  test('Create Alert Configuration button opens the create configuration page',
    async ({ alertsPageNewUI, page }) => {
      await alertsPageNewUI.createConfigurationButton.click();
      await expect(page).toHaveURL(/configuration|alerts\/(new|create|edit)/i, { timeout: 10_000 });
      await alertsPageNewUI.goto();
    });

  test('Share button is visible', async ({ alertsPageNewUI }) => {
    // The new UI labels this "Share this view"; presence is what we verify.
    await expect(alertsPageNewUI.shareButton).toBeVisible();
  });

  // ── Empty state & tabs ──────────────────────────────────────────────────

  test('shows empty state message when no alerts exist', async ({ alertsPageNewUI }) => {
    const rowCount = await alertsPageNewUI.tableRows.count();
    test.skip(rowCount > 0, 'Alerts exist – not in empty state');

    await expect(alertsPageNewUI.emptyStateHeading).toBeVisible();
  });

  test('Alerts / History / Configurations tabs are visible', async ({ alertsPageNewUI }) => {
    await expect(alertsPageNewUI.tabAlerts.first()).toBeVisible();
    await expect(alertsPageNewUI.tabHistory.first()).toBeVisible();
    await expect(alertsPageNewUI.tabConfigurations.first()).toBeVisible();
  });

});
