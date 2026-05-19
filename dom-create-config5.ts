import { chromium } from '@playwright/test';
import * as path from 'path';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const ctx     = await browser.newContext({ storageState: path.resolve('./.auth/user.json') });
  const page    = await ctx.newPage();

  await page.goto('https://qa.monitor.unitq.com/alerts/v2');
  await page.locator('tr:has(td[role="cell"])').first().waitFor({ state: 'visible', timeout: 25_000 });
  await page.getByRole('button', { name: /create.*configuration/i }).first().click();
  await page.waitForTimeout(3000);

  // 1. Touch name field and blur to trigger validation
  const nameInput = page.locator('#mat-input-1');
  await nameInput.click();
  await nameInput.press('Tab'); // blur to trigger validation
  await page.waitForTimeout(500);

  const nameFieldAfterBlur = await page.$eval('mat-form-field.name-field', el => ({
    cls: el.className,
    errorHtml: el.querySelector('mat-error')?.outerHTML ?? 'NO ERROR',
    errorText: el.querySelector('mat-error')?.textContent?.trim() ?? '',
  }));
  console.log('\n=== NAME FIELD AFTER BLUR ===\n', JSON.stringify(nameFieldAfterBlur, null, 2));

  // 2. Check the "select type" section heading
  const selectTypeSection = await page.$eval('body', b => {
    const allText = Array.from(b.querySelectorAll('*'));
    const el = allText.find(e => e.children.length < 3 && /select type/i.test(e.textContent ?? '') && e.textContent!.trim().length < 50);
    return el ? { tag: el.tagName, cls: el.className, html: el.outerHTML.slice(0, 200) } : 'NOT FOUND';
  });
  console.log('\n=== SELECT TYPE SECTION ===\n', JSON.stringify(selectTypeSection, null, 2));

  // 3. Get the "Configuration Name *" label area  
  const nameLabelHtml = await page.$eval('mat-form-field.name-field mat-label', el => el.outerHTML);
  console.log('\n=== NAME LABEL ===\n', nameLabelHtml);

  // 4. Get the full "type" radio group with all options
  const typeGroup = await page.$eval('[formcontrolname="type"]', el => el.outerHTML.slice(0, 1200));
  console.log('\n=== TYPE RADIO GROUP ===\n', typeGroup);

  // 5. Confirm min volume input (find the input with value=10 and get context)
  const minVolSection = await page.$eval('body', b => {
    const inputs = Array.from(b.querySelectorAll('input'));
    const vol = inputs.find(i => i.value === '10');
    if (!vol) return 'NOT FOUND';
    let p = vol;
    for (let i = 0; i < 6; i++) p = p.parentElement ?? p;
    return p.outerHTML.slice(0, 600);
  });
  console.log('\n=== MIN VOLUME SECTION ===\n', minVolSection);

  // 6. Enter an existing name, select categories, try to save - check uniqueness error
  // First find an existing config name from the alerts table
  await page.goto('https://qa.monitor.unitq.com/alerts/v2');
  await page.locator('tr:has(td[role="cell"])').first().waitFor({ state: 'visible', timeout: 20_000 });
  const existingName = await page.locator('td.cdk-column-configName').first().innerText();
  console.log('\n=== EXISTING CONFIG NAME ===', existingName.trim());

  await browser.close();
})();
