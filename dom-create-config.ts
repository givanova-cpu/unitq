import { chromium } from '@playwright/test';
import * as path from 'path';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const ctx     = await browser.newContext({ storageState: path.resolve('./.auth/user.json') });
  const page    = await ctx.newPage();

  await page.goto('https://qa.monitor.unitq.com/alerts/v2');
  await page.locator('tr:has(td[role="cell"])').first().waitFor({ state: 'visible', timeout: 25_000 });

  // Click "Create Alert Configuration" button
  await page.getByRole('button', { name: /create.*configuration/i }).first().click();
  await page.waitForTimeout(2000);
  console.log('\n=== URL ===', page.url());

  // Dump the form HTML
  const formHtml = await page.$eval('body', b => {
    const form = b.querySelector('form, [class*="create"], [class*="config"], mat-stepper, .page-content, main');
    return form ? form.outerHTML.slice(0, 6000) : b.innerHTML.slice(0, 6000);
  });
  console.log('\n=== FORM HTML ===\n', formHtml);

  // Try submitting with empty fields to trigger validation errors
  const submitBtn = page.getByRole('button', { name: /next|save|create|submit/i }).first();
  if (await submitBtn.isVisible()) {
    await submitBtn.click();
    await page.waitForTimeout(1000);
    const errorsHtml = await page.$eval('body', b => {
      const errs = Array.from(b.querySelectorAll('mat-error, .mat-error, [class*="error"], [role="alert"]'));
      return errs.map(e => ({ cls: e.className, text: e.textContent?.trim() }));
    });
    console.log('\n=== VALIDATION ERRORS ===\n', JSON.stringify(errorsHtml, null, 2));
  }

  await browser.close();
})();
