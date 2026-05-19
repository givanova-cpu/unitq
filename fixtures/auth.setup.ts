import { test as setup, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';
import { LoginPage } from '../pages/LoginPage';
import { TenantSwitcher } from '../pages/TenantSwitcher';

export const AUTH_STATE_PATH       = path.resolve(__dirname, '../.auth/user.json');
export const AUTH_STATE_NEWUI_PATH = path.resolve(__dirname, '../.auth/user-newui.json');

// Reuse saved session if it's younger than this. Okta sessions typically last
// several hours, so 1 hour is a safe cache window.
const SESSION_TTL_MS = 60 * 60 * 1000;

setup.setTimeout(90_000);

setup('authenticate', async ({ page }) => {
  // ── Fast path: reuse a recent saved session ──────────────────────────────
  if (fs.existsSync(AUTH_STATE_PATH)) {
    const ageMs = Date.now() - fs.statSync(AUTH_STATE_PATH).mtimeMs;
    if (ageMs < SESSION_TTL_MS) {
      console.log(
        `♻️   Reusing cached session (${Math.round(ageMs / 1000)}s old) — ` +
        `delete .auth/user.json to force a fresh login`,
      );
      return;
    }
    console.log(`⌛  Cached session is ${Math.round(ageMs / 60_000)}min old — refreshing…`);
  }

  // ── Slow path: log in, switch tenant, save session ───────────────────────
  const email    = process.env.TEST_USERNAME ?? 'givanova+test@unitq.com';
  const password = process.env.TEST_PASSWORD ?? 'Test12345!';
  const tenant   = process.env.TEST_TENANT   ?? 'Udemy';

  const loginPage = new LoginPage(page);
  await loginPage.gotoSignIn();
  await loginPage.login(email, password);

  const switcher = new TenantSwitcher(page);
  await switcher.tenantNameLabel.waitFor({ state: 'attached', timeout: 15_000 });

  const initialTenant = await switcher.getCurrentTenant();
  console.log(`🔎  Initial tenant after login: "${initialTenant}"`);

  if (initialTenant.toLowerCase() !== tenant.toLowerCase()) {
    console.log(`🔄  Switching tenant from "${initialTenant}" → "${tenant}"…`);
    try {
      await switcher.selectTenant(tenant);
    } catch (err) {
      await page.screenshot({
        path: path.resolve(__dirname, '../reports/tenant-switch-failure.png'),
        fullPage: true,
      });
      throw err;
    }
  }

  const finalTenant = await switcher.getCurrentTenant();
  expect(finalTenant.toLowerCase(), `Tenant was "${finalTenant}" but expected "${tenant}"`)
    .toBe(tenant.toLowerCase());
  console.log(`🏢  Confirmed tenant: "${finalTenant}"`);

  await page.goto('/alerts/v2');
  await page.locator('table')
    .or(page.getByText(/catch issues early/i))
    .first()
    .waitFor({ timeout: 15_000 });

  await page.context().storageState({ path: AUTH_STATE_PATH });
  console.log(`✅  Session saved → ${AUTH_STATE_PATH}`);
});
