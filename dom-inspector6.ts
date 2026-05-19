import { chromium } from '@playwright/test';
import * as path from 'path';
(async () => {
  const browser = await chromium.launch({ headless: true });
  const ctx     = await browser.newContext({ storageState: path.resolve('./.auth/user.json') });
  const page    = await ctx.newPage();
  await page.goto('https://qa.monitor.unitq.com/alerts/v2');
  await page.locator('tr:has(td[role="cell"])').first().waitFor({ state: 'visible', timeout: 25_000 });

  await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.locator('.uq-clipboard-button').click();
  await page.waitForTimeout(1000);

  // Check for snackbar/toast
  const snackHtml = await page.$eval('body', b => {
    const snack = b.querySelector('mat-snack-bar-container, .mat-snack-bar-container, [class*="snack"], [class*="toast"], mat-simple-snackbar');
    return snack ? snack.outerHTML.slice(0, 300) : 'NO SNACKBAR';
  });
  console.log('\n=== SNACKBAR AFTER SHARE ===\n', snackHtml);

  // Try reading clipboard
  const clip = await page.evaluate(async () => {
    try { return await navigator.clipboard.readText(); } catch(e) { return 'ERROR: ' + e; }
  });
  console.log('\n=== CLIPBOARD ===', clip);

  // Check URL change after sort + share
  await page.locator('th[role="columnheader"]').filter({ hasText: 'Name' }).click();
  await page.waitForTimeout(500);
  console.log('\n=== URL AFTER SORT ===', page.url());

  await browser.close();
})();
