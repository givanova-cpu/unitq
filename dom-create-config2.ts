import { chromium } from '@playwright/test';
import * as path from 'path';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const ctx     = await browser.newContext({ storageState: path.resolve('./.auth/user.json') });
  const page    = await ctx.newPage();

  await page.goto('https://qa.monitor.unitq.com/alerts/v2/configuration/create');
  // Wait for some form element
  await page.waitForTimeout(4000);
  console.log('\n=== URL ===', page.url());

  // Get all input fields, selects, mat-form-fields
  const inputs = await page.$$eval('mat-form-field, input, mat-select, textarea', els =>
    els.map(el => ({
      tag: el.tagName,
      cls: el.className.slice(0, 80),
      placeholder: el.getAttribute('placeholder') ?? '',
      id: el.id,
      label: el.closest('mat-form-field')?.querySelector('mat-label, label')?.textContent?.trim() ?? '',
      outerHtml: el.outerHTML.slice(0, 300),
    }))
  );
  console.log('\n=== FORM FIELDS ===');
  inputs.forEach(i => console.log(JSON.stringify(i)));

  // Get all visible text on the page (labels, headings, error hints)
  const texts = await page.$$eval('mat-label, mat-hint, mat-error, h1, h2, h3, .mat-title, .page-title, [class*="title"]', els =>
    els.map(el => ({ tag: el.tagName, cls: el.className, text: el.textContent?.trim() }))
  );
  console.log('\n=== LABELS / HEADINGS ===');
  texts.forEach(t => console.log(JSON.stringify(t)));

  // Get all buttons
  const btns = await page.$$eval('button', btns =>
    btns.map(b => ({ text: b.textContent?.trim(), disabled: b.disabled, cls: b.className.slice(0, 60) }))
  );
  console.log('\n=== BUTTONS ===');
  btns.forEach(b => console.log(JSON.stringify(b)));

  // Full page screenshot
  await page.screenshot({ path: 'reports/create-config-page.png', fullPage: true });
  console.log('\nScreenshot: reports/create-config-page.png');

  await browser.close();
})();
