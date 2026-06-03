/**
 * ENG-1260 — Individual Categories: checkboxes at level 3-5 not marked as checked
 *
 * Regression test for a CDK virtual scroll + ChangeDetectionStrategy.OnPush bug:
 * the scrollViewPortTrackBy function in TreeComponent did not include node.selected,
 * so after clicking a leaf-node checkbox (levels 3-5) the [checked]="node.selected"
 * binding was never re-evaluated and the checkbox stayed visually unchecked.
 *
 * Tree depth mapping (inline padding-left on .tree-node):
 *   Level 1 = depth 0 → padding-left: 0rem
 *   Level 2 = depth 1 → padding-left: 2rem (32px)
 *   Level 3 = depth 2 → padding-left: 4rem (64px)  ← previously broken
 *
 * Strategy: use the search box to trigger tree.expandAll(). This reveals nodes at
 * ALL depths without needing to expand level by level. Then find a node with
 * padding-left ≥ 4rem (depth 2+) and verify its checkbox becomes checked on click.
 */
import { expect, Locator, Page } from '@playwright/test';
import { test } from '../../../fixtures/base.fixture';

const PANEL = '.mat-menu-panel';
const TREE_NODE = `${PANEL} .tree-node:not(.select-all-node)`;

// 4rem at 16px base = 64px → tree depth 2 = "Level 3" in user-facing terms
const MIN_DEEP_PADDING_PX = 64;
// 2rem = 32px → depth 1 = "Level 2"
const MIN_L2_PADDING_PX = 32;

/** Returns the first visible checkbox in a tree node with padding >= minPx. */
async function findFirstDeepCheckbox(page: Page, minPx: number): Promise<Locator | null> {
  for (const node of await page.locator(TREE_NODE).all()) {
    const pl = await node.evaluate((el: HTMLElement) =>
      parseFloat(getComputedStyle(el).paddingLeft) || 0,
    );
    if (pl >= minPx) {
      const cb = node.locator('mat-checkbox').first();
      if (await cb.isVisible()) return cb;
    }
  }
  return null;
}

/**
 * Opens the categories dropdown and types a search term to trigger expandAll(),
 * which reveals nodes at all depths without manual level-by-level clicking.
 */
async function openAndSearch(page: Page, term: string) {
  const trigger = page.locator('uq-individual-monitors button.trigger');
  await trigger.waitFor({ state: 'visible', timeout: 10_000 });
  await trigger.click();

  // Wait for the first real tree node to appear
  await page.locator(TREE_NODE).first().waitFor({ state: 'visible', timeout: 10_000 });

  // Type in search box — this fires filterBy$.next(term) → tree.expandAll()
  const searchInput = page.locator(`${PANEL} input[placeholder*="Search"]`);
  await searchInput.fill(term);

  // Wait for the tree to settle after search+expand
  await page.waitForTimeout(800);
}

test.describe('ENG-1260 · Individual Categories tree — level 3+ checkbox state', () => {

  test.beforeEach(async ({ createConfigPage }) => {
    await createConfigPage.goto();
    await createConfigPage.categoryOption.click();
    await createConfigPage.selectCategoriesHeading.waitFor({ state: 'visible', timeout: 8_000 });
    await createConfigPage.individualCategoriesOption.click();
  });

  test('clicking a level-3 category checkbox shows it as visually checked', async ({ page }) => {
    // Search triggers expandAll — exposes all depth levels
    await openAndSearch(page, 'a');

    const level3cb = await findFirstDeepCheckbox(page, MIN_DEEP_PADDING_PX);
    test.skip(!level3cb, 'No level-3+ categories in this tenant — cannot run ENG-1260 regression');

    await level3cb!.click();
    await page.waitForTimeout(300);

    const cls = await level3cb!.getAttribute('class') ?? '';
    expect(
      cls,
      'Level-3 category checkbox must show as checked after clicking (ENG-1260 regression)',
    ).toContain('mat-checkbox-checked');
  });

  test('multiple level-3+ checkboxes can be checked independently', async ({ page }) => {
    await openAndSearch(page, 'a');

    const deepCbs: Locator[] = [];
    for (const node of await page.locator(TREE_NODE).all()) {
      const pl = await node.evaluate((el: HTMLElement) =>
        parseFloat(getComputedStyle(el).paddingLeft) || 0,
      );
      if (pl >= MIN_DEEP_PADDING_PX) {
        const cb = node.locator('mat-checkbox').first();
        if (await cb.isVisible()) deepCbs.push(cb);
      }
      if (deepCbs.length >= 2) break;
    }

    test.skip(deepCbs.length < 2, 'Fewer than 2 level-3+ categories in this tenant');

    await deepCbs[0].click();
    await page.waitForTimeout(200);
    await deepCbs[1].click();
    await page.waitForTimeout(200);

    const cls0 = await deepCbs[0].getAttribute('class') ?? '';
    const cls1 = await deepCbs[1].getAttribute('class') ?? '';

    expect(cls0, 'First level-3+ checkbox should be checked').toContain('mat-checkbox-checked');
    expect(cls1, 'Second level-3+ checkbox should be checked').toContain('mat-checkbox-checked');
  });

  // ── Smoke: works on any tenant regardless of depth ────────────────────────
  // Verifies the core checkbox-checked behavior for ANY leaf category.
  // A leaf node has no visible toggle button — its tree-node sits at
  // some depth but has no expandable children.
  test('any category checkbox shows as checked after clicking', async ({ page }) => {
    await openAndSearch(page, 'a');

    // Find any visible checkbox inside a tree node
    let anyCheckbox: Locator | null = null;
    for (const node of await page.locator(TREE_NODE).all()) {
      const cb = node.locator('mat-checkbox').first();
      if (await cb.isVisible()) {
        anyCheckbox = cb;
        break;
      }
    }

    expect(anyCheckbox, 'At least one category must be visible after search').not.toBeNull();

    await anyCheckbox!.click();
    await page.waitForTimeout(300);

    const cls = await anyCheckbox!.getAttribute('class') ?? '';
    expect(cls, 'Category checkbox must show as checked after clicking').toContain('mat-checkbox-checked');
  });

});
