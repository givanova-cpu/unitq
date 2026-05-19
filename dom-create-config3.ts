import { chromium } from '@playwright/test';
import * as path from 'path';

(async () => {
  const browser = await chromium.launch({ headless: false }); // visible for debug
  const ctx     = await browser.newContext({ storageState: path.resolve('./.auth/user.json') });
  const page    = await ctx.newPage();

  // Navigate via the alerts page then click button
  await page.goto('https://qa.monitor.unitq.com/alerts/v2');
  await page.locator('tr:has(td[role="cell"])').first().waitFor({ state: 'visible', timeout: 25_000 });

  await page.getByRole('button', { name: /create.*configuration/i }).first().click();
  
  // Wait for form to appear
  await page.waitForTimeout(3000);
  console.log('\n=== URL ===', page.url());

  // Look broadly for any rendered content
  const bodyText = await page.evaluate(() => document.body.innerText.slice(0, 2000));
  console.log('\n=== PAGE TEXT ===\n', bodyText);

  const inputs = await page.$$eval('input, mat-select, textarea', els =>
    els.map(el => ({
      tag: el.tagName,
      type: el.getAttribute('type'),
      placeholder: el.getAttribute('placeholder'),
      id: el.id,
      name: el.getAttribute('name'),
      value: (el as HTMLInputElement).value,
    }))
  );
  console.log('\n=== INPUTS ===', JSON.stringify(inputs, null, 2));

  const matFields = await page.$$eval('mat-form-field', els =>
    els.map(el => ({ label: el.querySelector('mat-label')?.textContent?.trim(), html: el.outerHTML.slice(0, 400) }))
  );
  console.log('\n=== MAT-FORM-FIELDS ===', JSON.stringify(matFields, null, 2));

  await page.screenshot({ path: 'reports/create-config-page2.png', fullPage: true });
  console.log('\nScreenshot saved');

  await page.waitForTimeout(2000);
  await browser.close();
})();
