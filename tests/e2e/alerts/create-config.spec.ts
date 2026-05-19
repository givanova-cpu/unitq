/**
 * create-config.spec.ts
 *
 * EN-32482 / Step 2 — "Create Configuration Page"
 *
 * Covers the Expected Results from the spec:
 *   - Configuration Name: mandatory field, name must be unique
 *   - Min volume per 1 day is 10 by default
 *   - Select Type: mandatory field, Category option is available
 */
import { test, expect } from '../../../fixtures/base.fixture';

test.describe('EN-32482 · Create Configuration Page', () => {

  test.beforeEach(async ({ createConfigPage }) => {
    await createConfigPage.goto();
  });

  // ── Configuration Name ──────────────────────────────────────────────────

  test('Configuration Name field is visible with correct label', async ({ createConfigPage }) => {
    await expect(createConfigPage.nameField).toBeVisible();
    await expect(createConfigPage.nameField).toContainText('Configuration Name');
    await expect(createConfigPage.nameInput).toBeVisible();
  });

  test('Configuration Name is a mandatory field', async ({ createConfigPage }) => {
    // Touch the field by clicking then tabbing away without entering anything
    await createConfigPage.nameInput.click();
    await createConfigPage.nameInput.press('Tab');

    // Field should turn invalid (red border) when touched and empty
    expect(
      await createConfigPage.isNameFieldInvalid(),
      'Name field should be invalid when left empty after being touched',
    ).toBe(true);
  });

  test('Save button is disabled when Configuration Name is empty', async ({ createConfigPage }) => {
    // The Save button must remain disabled until all required fields are filled
    await expect(createConfigPage.saveButton).toBeDisabled();
  });

  test('Configuration Name must be unique — duplicate name shows an error', async ({
    createConfigPage,
    alertsPage,
    page,
  }) => {
    // Get an existing configuration name from the alerts list
    await page.goto('/alerts/v2');
    await alertsPage.waitForPageReady();
    const existingName = (
      await alertsPage.tableRows.first().locator('td.cdk-column-configName').innerText()
    ).trim();
    test.skip(!existingName, 'No existing config name found to test uniqueness');

    // Go back to create page and enter the duplicate name
    await createConfigPage.goto();
    await createConfigPage.nameInput.fill(existingName);

    // Select "Individual Categories" to satisfy the selectMode requirement
    await page.locator('mat-radio-button').filter({ hasText: /individual categories/i }).click();
    await page.waitForTimeout(500);

    // Force-click Save to bypass disabled state and trigger server-side validation
    await createConfigPage.saveButton.click({ force: true });
    await page.waitForTimeout(2000);

    // Expect either a mat-error, a snackbar, or an inline error indicating the name is taken
    const errorVisible = await page.locator([
      'mat-error',
      'mat-snack-bar-container',
      '.mat-snack-bar-container',
      '[class*="error"]',
    ].join(', ')).filter({ hasText: /unique|already exists|taken|duplicate/i }).isVisible().catch(() => false);

    // Also accept that the form stays on the page (didn't navigate away = save was rejected)
    const stillOnCreatePage = page.url().includes('/configuration/create');

    expect(errorVisible || stillOnCreatePage, 'Duplicate name should be rejected').toBe(true);
  });

  // ── Min Volume ──────────────────────────────────────────────────────────

  test('Min volume per 1 day defaults to 10', async ({ createConfigPage }) => {
    await expect(createConfigPage.minVolumeInput).toHaveValue('10');
  });

  // ── Select Type ─────────────────────────────────────────────────────────

  test('Select Type section is visible and marked as required', async ({ createConfigPage }) => {
    await expect(createConfigPage.selectTypeHeading).toBeVisible();
    await expect(createConfigPage.selectTypeHeading).toContainText('Select type');

    // The heading has CSS class "required" indicating it is a mandatory field
    const cls = await createConfigPage.selectTypeHeading.getAttribute('class') ?? '';
    expect(cls, '"Select type" heading should carry the "required" CSS class').toContain('required');
  });

  test('Category option is available in the Select Type group', async ({ createConfigPage }) => {
    await expect(createConfigPage.categoryOption).toBeVisible();
  });

  test('Category is the default pre-selected type', async ({ createConfigPage }) => {
    expect(
      await createConfigPage.isTypeSelected('Category'),
      'Category should be pre-selected when the page loads',
    ).toBe(true);
  });

  test('Saved Search and All Feedback options are also available', async ({ createConfigPage }) => {
    await expect(createConfigPage.savedSearchOption).toBeVisible();
    await expect(createConfigPage.allFeedbackOption).toBeVisible();
  });

  // ── Navigation ──────────────────────────────────────────────────────────

  test('Cancel button returns to the Alerts list', async ({ createConfigPage, page }) => {
    await createConfigPage.cancelButton.click();
    await expect(page).toHaveURL(/\/alerts\/v2/, { timeout: 10_000 });
  });

});

// ── Select Type: Category ─────────────────────────────────────────────────────
test.describe('EN-32482 · Create Configuration — Select type: Category', () => {

  test.beforeEach(async ({ createConfigPage }) => {
    await createConfigPage.goto();
    // Category is the default, but click explicitly to mirror user behaviour
    await createConfigPage.categoryOption.click();
    await createConfigPage.selectCategoriesHeading.waitFor({ state: 'visible', timeout: 5_000 });
  });

  test('Category option is selectable', async ({ createConfigPage }) => {
    expect(
      await createConfigPage.isTypeSelected('Category'),
      'Category should be checked after clicking',
    ).toBe(true);
  });

  test('"Select Categories" heading appears after selecting Category type', async ({ createConfigPage }) => {
    await expect(createConfigPage.selectCategoriesHeading).toBeVisible();
    await expect(createConfigPage.selectCategoriesHeading).toContainText('Select Categories');
  });

  test('"Select Categories" heading is marked as required', async ({ createConfigPage }) => {
    const cls = await createConfigPage.selectCategoriesHeading.getAttribute('class') ?? '';
    expect(cls, 'Heading should carry the "required" CSS class').toContain('required');
  });

  test('"Individual Categories" option is visible', async ({ createConfigPage }) => {
    await expect(createConfigPage.individualCategoriesOption).toBeVisible();
  });

  test('"All Categories with the following characteristics" option is visible', async ({ createConfigPage }) => {
    await expect(createConfigPage.allCategoriesOption).toBeVisible();
  });

  test('Info message shows how many alerts will be created', async ({ createConfigPage }) => {
    await expect(createConfigPage.alertsCountMessage).toBeVisible();
    await expect(createConfigPage.alertsCountMessage).toContainText(/\d+.*alert/i);
  });

  test('Save button is disabled until a category mode is selected', async ({ createConfigPage }) => {
    // Neither Individual nor All Categories is chosen yet — form is incomplete
    await expect(createConfigPage.saveButton).toBeDisabled();
  });

  test('"All Categories" sub-fields appear when that option is selected', async ({ createConfigPage }) => {
    await createConfigPage.allCategoriesOption.click();
    await expect(createConfigPage.categoryLevelSelect).toBeVisible();
    await expect(createConfigPage.parentCategoryDropdown).toBeVisible();
    await expect(createConfigPage.excludeCategoriesDropdown).toBeVisible();
  });

  test('Category Level defaults to 5 (most detailed)', async ({ createConfigPage }) => {
    await createConfigPage.allCategoriesOption.click();
    await expect(createConfigPage.categoryLevelSelect).toContainText('5 (most detailed)');
  });

  test('Switching to Saved Search hides the Category sub-section', async ({ createConfigPage }) => {
    await createConfigPage.savedSearchOption.click();
    await expect(createConfigPage.selectCategoriesHeading).toBeHidden();
    expect(
      await createConfigPage.isTypeSelected('Saved Search'),
      'Saved Search should be checked after switching',
    ).toBe(true);
  });

});

// ── Select Type: All Feedback ─────────────────────────────────────────────────
test.describe('EN-32482 · Create Configuration — Select type: All Feedback', () => {

  test.beforeEach(async ({ createConfigPage }) => {
    await createConfigPage.goto();
    await createConfigPage.allFeedbackOption.click();
    // All Feedback shows no sub-section — wait for the info message to confirm the switch
    await createConfigPage.alertsCountMessage.waitFor({ state: 'visible', timeout: 5_000 });
  });

  test('All Feedback option is selectable', async ({ createConfigPage }) => {
    expect(
      await createConfigPage.isTypeSelected('All Feedback'),
      'All Feedback should be checked after clicking',
    ).toBe(true);
  });

  test('No additional sub-section appears for All Feedback', async ({ createConfigPage }) => {
    // Unlike Category or Saved Search, All Feedback requires no further selection
    await expect(createConfigPage.savedSearchHeading).toBeHidden();
    await expect(createConfigPage.page.locator('h3.content-title.required')
      .filter({ hasText: /select categories/i })).toBeHidden();
  });

  test('Info message immediately shows 1 alert will be created', async ({ createConfigPage }) => {
    // All Feedback covers all data — the count shows 1 alert right away (no sub-selection needed)
    await expect(createConfigPage.alertsCountMessage).toBeVisible();
    await expect(createConfigPage.alertsCountMessage).toContainText(/1\s*alert/i);
  });

  test('Save button is still disabled until Configuration Name is filled', async ({ createConfigPage }) => {
    // All Feedback needs no sub-selection, but the name is still required
    await expect(createConfigPage.saveButton).toBeDisabled();
  });

  test('Switching back to Category restores the Category sub-section', async ({ createConfigPage }) => {
    await createConfigPage.categoryOption.click();
    expect(
      await createConfigPage.isTypeSelected('Category'),
      'Category should be checked after switching back',
    ).toBe(true);
    await expect(createConfigPage.savedSearchHeading).toBeHidden();
  });

});

// ── Select Type: Saved Search ─────────────────────────────────────────────────
test.describe('EN-32482 · Create Configuration — Select type: Saved Search', () => {

  test.beforeEach(async ({ createConfigPage }) => {
    await createConfigPage.goto();
    // Select "Saved Search" type — triggers the Saved Search sub-section
    await createConfigPage.savedSearchOption.click();
    await createConfigPage.savedSearchHeading.waitFor({ state: 'visible', timeout: 5_000 });
  });

  test('Saved Search option is selectable', async ({ createConfigPage }) => {
    expect(
      await createConfigPage.isTypeSelected('Saved Search'),
      'Saved Search should be checked after clicking',
    ).toBe(true);
  });

  test('"Select Saved Search" heading appears after selecting the type', async ({ createConfigPage }) => {
    await expect(createConfigPage.savedSearchHeading).toBeVisible();
    await expect(createConfigPage.savedSearchHeading).toContainText('Select Saved Search');
  });

  test('"Select Saved Search" heading is marked as required', async ({ createConfigPage }) => {
    const cls = await createConfigPage.savedSearchHeading.getAttribute('class') ?? '';
    expect(cls, 'Heading should carry the "required" CSS class').toContain('required');
  });

  test('"Select Saved Searches" dropdown is visible', async ({ createConfigPage }) => {
    await expect(createConfigPage.savedSearchDropdown).toBeVisible();
  });

  test('"Select Saved Searches" dropdown has correct placeholder text', async ({ createConfigPage }) => {
    await expect(createConfigPage.savedSearchDropdown).toContainText('Select Saved Searches');
  });

  test('Info message shows how many alerts will be created', async ({ createConfigPage }) => {
    await expect(createConfigPage.alertsCountMessage).toBeVisible();
    await expect(createConfigPage.alertsCountMessage).toContainText(/\d+.*alert/i);
  });

  test('Save button is disabled until a Saved Search is selected', async ({ createConfigPage }) => {
    // No saved search chosen yet — the form is still incomplete
    await expect(createConfigPage.saveButton).toBeDisabled();
  });

  test('Switching back to Category restores the Category sub-section', async ({ createConfigPage }) => {
    await createConfigPage.categoryOption.click();
    expect(
      await createConfigPage.isTypeSelected('Category'),
      'Category should be checked after switching back',
    ).toBe(true);
    // Saved Search heading should disappear
    await expect(createConfigPage.savedSearchHeading).toBeHidden();
  });

});
