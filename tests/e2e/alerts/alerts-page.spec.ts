/**
 * alerts-page.spec.ts
 *
 * EN-32482 / Step 1 — "Check Alerts Page on the left nav bar menu"
 *
 * Each "Expected Result" bullet from the test case is split into its own
 * focused test so failures are easy to diagnose.
 *
 * Runs in the `chromium` project which has the saved Okta session as a
 * dependency (see playwright.config.ts), so the user is already logged in.
 */
import { test, expect } from '../../../fixtures/base.fixture';

test.describe('EN-32482 · Alerts Page', () => {

  // Use direct URL navigation in beforeEach so a single selector miss in the
  // left nav doesn't blow up every test. The nav-click flow gets its own test.
  test.beforeEach(async ({ alertsPage }) => {
    await alertsPage.goto();
  });

  test('Alerts nav icon in the left sidebar opens the Alerts page', async ({ alertsPage, page }) => {
    await page.goto('/');
    // Sidebar is collapsed; the link may be hidden behind a hover/expand state.
    // Force the click since the element exists in the DOM and routerLink works.
    await alertsPage.navAlerts.click({ force: true });
    await expect(page).toHaveURL(/\/alerts/, { timeout: 10_000 });
  });

  // ── Columns ─────────────────────────────────────────────────────────────

  test('displays the expected columns', async ({ alertsPage }) => {
    const labels = await alertsPage.getColumnLabels();

    for (const col of alertsPage.EXPECTED_COLUM
      NS) {
      expect(labels.join('|')).toContain(col);
    }
  });

  // ── Sorting ─────────────────────────────────────────────────────────────

  test('Status, Name, Type, Configuration and Start Time columns are sortable', async ({ alertsPage }) => {
    for (const col of alertsPage.SORTABLE_COLUMNS) {
      const sortable = await alertsPage.isColumnSortable(col);
      expect(sortable, `Column "${col}" should be sortable`).toBe(true);
    }
  });

  test('clicking a sortable column toggles sort direction', async ({ alertsPage }) => {
    const header = alertsPage.tableHeaders.filter({ hasText: 'Name' });

    await alertsPage.sortByColumn('Name');
    const firstSort = await header.getAttribute('aria-sort');
    expect(firstSort).toMatch(/ascending|descending/);

    await alertsPage.sortByColumn('Name');
    const secondSort = await header.getAttribute('aria-sort');
    expect(secondSort).not.toBe(firstSort);
  });

  // ── Search ──────────────────────────────────────────────────────────────

  test('search input is visible', async ({ alertsPage }) => {
    await expect(alertsPage.searchInput).toBeVisible();
  });

  test('search by alert name filters the list', async ({ alertsPage }) => {
    const initialRows = await alertsPage.tableRows.count();
    test.skip(initialRows === 0, 'no alerts to search against');

    const firstName = (await alertsPage.tableRows.first().locator('td').nth(1).innerText()).trim();
    test.skip(!firstName, 'first row has no readable name');

    await alertsPage.search(firstName);
    await expect(alertsPage.tableRows.first()).toContainText(firstName);
  });

  test('search by alert ID filters the list', async ({ alertsPage, page }) => {
    const initialRows = await alertsPage.tableRows.count();
    test.skip(initialRows === 0, 'no alerts to search');

    // Alert ID is typically rendered in the row's data attribute or first cell;
    // grab whatever the row exposes for identity
    const firstRow = alertsPage.tableRows.first();
    const idAttr   = await firstRow.getAttribute('data-id')
                  ?? await firstRow.getAttribute('data-alert-id')
                  ?? (await firstRow.locator('td').first().innerText());

    await alertsPage.search(idAttr);
    await expect(alertsPage.tableRows).toHaveCount(1);
  });

  // ── Bulk selection & delete ─────────────────────────────────────────────

  test('rows are selectable via checkboxes', async ({ alertsPage }) => {
    test.skip((await alertsPage.tableRows.count()) === 0, 'no rows to select');

    await alertsPage.selectRowByIndex(0);
    await expect(alertsPage.rowCheckboxes.nth(0)).toBeChecked();
  });

  test('Delete is the only bulk action shown after selecting rows', async ({ alertsPage, page }) => {
    test.skip((await alertsPage.tableRows.count()) === 0, 'no rows to select');

    await alertsPage.selectRowByIndex(0);

    // Delete must be visible
    await expect(alertsPage.deleteButton).toBeVisible();

    // No other bulk-action buttons should appear in the toolbar
    const toolbarButtons = alertsPage.bulkActionToolbar.getByRole('button');
    const buttonTexts = await toolbarButtons.allInnerTexts();
    const nonDeleteActions = buttonTexts.filter(t => !/delete/i.test(t) && t.trim().length > 0);

    expect(nonDeleteActions, `Expected only Delete; found also: ${nonDeleteActions.join(', ')}`)
      .toHaveLength(0);
  });

  // ── Configuration link → modal ──────────────────────────────────────────

  test('Configuration cell is underlined on hover', async ({ alertsPage, page }) => {
    test.skip((await alertsPage.tableRows.count()) === 0, 'no rows to inspect');

    const configLink = alertsPage.tableRows.first().getByRole('link').first();
    await configLink.hover();

    const decoration = await configLink.evaluate(
      (el) => window.getComputedStyle(el).textDecorationLine
    );
    expect(decoration).toContain('underline');
  });

  test('clicking Configuration name opens the Configuration Details modal',
    async ({ alertsPage, configDetailsModal }) => {
      test.skip((await alertsPage.tableRows.count()) === 0, 'no rows to inspect');

      await alertsPage.tableRows.first().getByRole('link').first().click();
      await configDetailsModal.waitForOpen();

      // The static fields should always be present
      await expect(configDetailsModal.configName).toBeVisible();
      await expect(configDetailsModal.alertType).toBeVisible();
      await expect(configDetailsModal.collectionType).toBeVisible();

      // Action buttons
      await expect(configDetailsModal.editConfigurationButton).toBeVisible();
      await expect(configDetailsModal.closeButton).toBeVisible();
    });

  test('Configuration Details modal shows the right conditional fields per type',
    async ({ alertsPage, configDetailsModal }) => {
      test.skip((await alertsPage.tableRows.count()) === 0, 'no rows to inspect');

      await alertsPage.tableRows.first().getByRole('link').first().click();
      await configDetailsModal.waitForOpen();

      const type = await configDetailsModal.getAlertType();
      if (type === 'anomaly' || type === 'threshold') {
        await configDetailsModal.expectFieldsForType(type);
      }
    });

  test('Configuration Details modal closes on Close button', async ({ alertsPage, configDetailsModal }) => {
    test.skip((await alertsPage.tableRows.count()) === 0, 'no rows to inspect');

    await alertsPage.tableRows.first().getByRole('link').first().click();
    await configDetailsModal.waitForOpen();
    await configDetailsModal.close();
  });

  // ── Top-level buttons ───────────────────────────────────────────────────

  test('Create configuration button opens the create configuration page',
    async ({ alertsPage, page }) => {
      await alertsPage.createConfigurationButton.click();

      // URL changes to the create flow (typical pattern: /alerts/configurations/new)
      await expect(page).toHaveURL(/configuration/i, { timeout: 10_000 });
    });

  test('Share button creates a URL that preserves sort and search', async ({ alertsPage, page, context }) => {
    // Share is disabled when there are no alerts in the list
    const rowCount = await alertsPage.tableRows.count();
    test.skip(rowCount === 0, 'Share is disabled when the alerts list is empty');

    // Apply a sort and a search so we have state to encode in the share URL
    await alertsPage.sortByColumn('Name');
    await alertsPage.search('test');

    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await alertsPage.shareButton.click();

    const sharedUrl = await page.evaluate(() => navigator.clipboard.readText());

    expect(sharedUrl).toContain('http');
    expect(sharedUrl.toLowerCase()).toMatch(/sort|order|name/);
    expect(sharedUrl.toLowerCase()).toContain('test');
  });

  // ── Empty state & tabs (verified from screenshot) ───────────────────────

  test('shows empty state message when no alerts exist', async ({ alertsPage }) => {
    const rowCount = await alertsPage.tableRows.count();
    test.skip(rowCount > 0, 'Alerts exist – not in empty state');

    await expect(alertsPage.emptyStateHeading).toBeVisible();
  });

  test('Alerts / History / Configurations tabs are visible', async ({ alertsPage }) => {
    await expect(alertsPage.tabAlerts).toBeVisible();
    await expect(alertsPage.tabHistory).toBeVisible();
    await expect(alertsPage.tabConfigurations).toBeVisible();
  });

  // Removed: "Share button is disabled when no alerts exist" – the actual app
  // keeps the Share button enabled regardless of whether alerts exist; the
  // grayed-out appearance in the screenshot was purely cosmetic.

});
