import { Page, expect } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * Page Object for the Create Alert Configuration page.
 *
 * URL: /alerts/v2/configuration/create
 *
 * Confirmed DOM (from live page inspection):
 *
 * Configuration Name
 *   <mat-form-field class="name-field"><input placeholder="Name"></mat-form-field>
 *   Goes invalid (mat-form-field-invalid) when touched and empty.
 *
 * Select type (mandatory, heading has class "required")
 *   <h3 class="mat-subheading-2 content-title required">Select type</h3>
 *   <mat-radio-group formcontrolname="type" class="alert-type-group">
 *     <mat-radio-button value="monitor">Category</mat-radio-button>   ← pre-selected
 *     <mat-radio-button value="saved_search">Saved Search</mat-radio-button>
 *     <mat-radio-button value="all_feedback">All Feedback</mat-radio-button>
 *   </mat-radio-group>
 *
 * Min volume (inside .strategy-definition)
 *   "Only alert if more than [10] pieces of feedback are received in 1 Day"
 *
 * Buttons
 *   <button>Cancel</button>
 *   <button disabled>Save & Apply Configuration</button>  ← disabled until form is valid
 */
export class CreateConfigPage extends BasePage {

  // ── Name field ────────────────────────────────────────────────────────────
  readonly nameField = this.page.locator('mat-form-field.name-field');
  readonly nameInput = this.nameField.locator('input[placeholder="Name"]');

  // ── Select Type section ───────────────────────────────────────────────────
  // Multiple sections share the .content-title.required class; filter to "Select type" specifically
  readonly selectTypeHeading = this.page.locator('h3.content-title.required').filter({ hasText: /^Select type$/i });
  readonly typeRadioGroup    = this.page.locator('mat-radio-group[formcontrolname="type"]');
  readonly categoryOption    = this.typeRadioGroup.locator('mat-radio-button').filter({ hasText: 'Category' });
  readonly savedSearchOption = this.typeRadioGroup.locator('mat-radio-button').filter({ hasText: 'Saved Search' });
  readonly allFeedbackOption = this.typeRadioGroup.locator('mat-radio-button').filter({ hasText: 'All Feedback' });

  // ── Category type specific ────────────────────────────────────────────────
  // Appears when "Category" type is selected.
  //
  // Heading: <h3 class="content-title required">Select Categories</h3>
  // Radio group formcontrolname="selectMode":
  //   <mat-radio-button value="individual">Individual Categories</mat-radio-button>
  //   <mat-radio-button value="byCharacteristics">All Categories with the following characteristics</mat-radio-button>
  //
  // When "All Categories" is chosen, these sub-fields appear:
  //   <mat-form-field class="monitor-level-field"> Category Level (1-5, default 5) </mat-form-field>
  //   <uq-parent-monitors>  Parent Category dropdown  </uq-parent-monitors>
  //   <uq-excluded-monitors> Exclude Categories (optional) </uq-excluded-monitors>
  readonly selectCategoriesHeading = this.page.locator('h3.content-title.required')
                                               .filter({ hasText: /^Select Categories$/i });
  readonly selectModeRadioGroup        = this.page.locator('mat-radio-group[formcontrolname="selectMode"]');
  readonly individualCategoriesOption  = this.selectModeRadioGroup.locator('mat-radio-button')
                                                                   .filter({ hasText: /individual categories/i });
  readonly allCategoriesOption         = this.selectModeRadioGroup.locator('mat-radio-button')
                                                                   .filter({ hasText: /all categories with/i });

  // Sub-fields visible when "All Categories with characteristics" is selected
  readonly categoryLevelSelect       = this.page.locator('mat-form-field.monitor-level-field mat-select');
  readonly parentCategoryDropdown    = this.page.locator('uq-parent-monitors button.trigger');
  readonly excludeCategoriesDropdown = this.page.locator('uq-excluded-monitors button.trigger');

  // ── Saved Search type specific ────────────────────────────────────────────
  // Appears below the type radio group when "Saved Search" is selected.
  // Heading:  <h3 class="content-title required">Select Saved Search</h3>
  // Dropdown: <uq-collection-dropdown placeholder="Select Saved Searches">
  //             <button class="trigger">Select Saved Searches</button>
  readonly savedSearchHeading  = this.page.locator('h3.content-title.required')
                                           .filter({ hasText: /^Select Saved Search$/i });
  readonly savedSearchDropdown = this.page.locator(
    'uq-collection-dropdown[placeholder="Select Saved Searches"] button.trigger',
  );

  // ── Alerts count info message (visible for all types) ────────────────────
  // <uq-message class="alerts-count-message"> This configuration will create 0 alerts.
  readonly alertsCountMessage = this.page.locator('uq-message.alerts-count-message');

  // ── Min volume ────────────────────────────────────────────────────────────
  // "Only alert if more than [10] pieces of feedback are received in 1 Day"
  readonly minVolumeInput = this.page.locator('div.strategy-definition mat-form-field input');

  // ── Buttons ───────────────────────────────────────────────────────────────
  readonly saveButton   = this.page.getByRole('button', { name: /save.*apply/i });
  readonly cancelButton = this.page.getByRole('button', { name: /^cancel$/i });

  constructor(page: Page) {
    super(page);
  }

  async goto() {
    await this.page.goto('/alerts/v2/configuration/create');
    await this.nameInput.waitFor({ state: 'visible', timeout: 15_000 });
  }

  /** Returns true when the name field is in an invalid (red-border) state */
  async isNameFieldInvalid(): Promise<boolean> {
    const cls = await this.nameField.getAttribute('class') ?? '';
    return cls.includes('mat-form-field-invalid');
  }

  /** Returns true when the given type option is currently selected */
  async isTypeSelected(option: 'Category' | 'Saved Search' | 'All Feedback'): Promise<boolean> {
    const btn = this.typeRadioGroup.locator('mat-radio-button').filter({ hasText: option });
    const cls = await btn.getAttribute('class') ?? '';
    return cls.includes('mat-radio-checked');
  }
}
