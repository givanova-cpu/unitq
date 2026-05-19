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

  // 1. Get the Config Name field HTML
  const nameFieldHtml = await page.$eval('mat-form-field.name-field', el => el.outerHTML.slice(0, 800));
  console.log('\n=== NAME FIELD HTML ===\n', nameFieldHtml);

  // 2. Get the "Select type" section (radio group for Category/Saved Search/All Feedback)
  const typeSection = await page.$eval('body', b => {
    const radios = Array.from(b.querySelectorAll('mat-radio-group'));
    return radios.map(rg => ({
      name: rg.getAttribute('name'),
      html: rg.outerHTML.slice(0, 600),
    }));
  });
  console.log('\n=== RADIO GROUPS ===');
  typeSection.forEach(r => console.log(r.html, '\n---'));

  // 3. Get the min volume field
  const minVolHtml = await page.$eval('#mat-input-3', el => {
    let p = el;
    for (let i = 0; i < 4; i++) p = p.parentElement ?? p;
    return p.outerHTML.slice(0, 500);
  });
  console.log('\n=== MIN VOLUME FIELD ANCESTOR ===\n', minVolHtml);

  // 4. Touch the name field and click Save to trigger validation
  await page.locator('#mat-input-1').click();
  await page.locator('#mat-input-1').blur();
  await page.getByRole('button', { name: /save.*apply|save.*configuration/i }).click();
  await page.waitForTimeout(1500);

  const errors = await page.$$eval('mat-error', els => 
    els.map(e => ({ text: e.textContent?.trim(), html: e.outerHTML }))
  );
  console.log('\n=== VALIDATION ERRORS ===\n', JSON.stringify(errors, null, 2));

  // 5. Get the "Select type" heading/label HTML to confirm selector
  const sectionHeadings = await page.$$eval('.section-title, [class*="section-header"], [class*="step-title"], mat-label', els =>
    els.map(el => ({ tag: el.tagName, cls: el.className, text: el.textContent?.trim() }))
  );
  console.log('\n=== SECTION HEADINGS ===\n', JSON.stringify(sectionHeadings, null, 2));

  // 6. Buttons
  const btns = await page.$$eval('button', b =>
    b.map(btn => ({ text: btn.textContent?.trim().slice(0, 40), disabled: btn.disabled }))
  );
  console.log('\n=== BUTTONS ===\n', JSON.stringify(btns, null, 2));

  await browser.close();
})();
