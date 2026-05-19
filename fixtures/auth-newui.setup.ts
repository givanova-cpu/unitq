import { test as setup, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';
import { TenantSwitcher } from '../pages/TenantSwitcher';

/**
 * Auth setup for the new beta UI at https://beta.app.unitq.com.
 *
 * Mirrors auth.setup.ts but starts the SSO flow from the beta origin so the
 * resulting session cookies land on beta.app.unitq.com (not qa.monitor.unitq.com).
 *
 * Saved storage state file: .auth/user-newui.json
 */
export const NEWUI_AUTH_STATE_PATH = path.resolve(__dirname, '../.auth/user-newui.json');

const NEWUI_BASE  = 'https://dev.app.unitq.com';
const SESSION_TTL_MS = 60 * 60 * 1000;

setup.setTimeout(360_000);

setup('authenticate (new UI)', async ({ page }) => {
  if (fs.existsSync(NEWUI_AUTH_STATE_PATH)) {
    const ageMs = Date.now() - fs.statSync(NEWUI_AUTH_STATE_PATH).mtimeMs;
    if (ageMs < SESSION_TTL_MS) {
      console.log(
        `♻️   Reusing cached new-UI session (${Math.round(ageMs / 1000)}s old) — ` +
        `delete .auth/user-newui.json to force a fresh login`,
      );
      return;
    }
    console.log(`⌛  Cached new-UI session is ${Math.round(ageMs / 60_000)}min old — refreshing…`);
  }

  // Beta uses a different auth realm than the legacy UI, so it needs its
  // own credentials. Falls back to the legacy creds for convenience but
  // those are known to fail against beta — set TEST_USERNAME_NEWUI /
  // TEST_PASSWORD_NEWUI in .env for this to succeed.
  const email    = process.env.TEST_USERNAME_NEWUI ?? process.env.TEST_USERNAME ?? 'givanova+test@unitq.com';
  const password = process.env.TEST_PASSWORD_NEWUI ?? process.env.TEST_PASSWORD ?? 'Test12345!';
  const tenant   = process.env.TEST_TENANT_NEWUI   ?? process.env.TEST_TENANT   ?? 'Udemy';

  // Start login from the beta domain so post-login cookies land here.
  await page.goto(`${NEWUI_BASE}/login`);

  // ─── MANUAL LOGIN ──────────────────────────────────────────────────────────
  // The automated Google + Okta SAML + MFA chain proved too fragile (Okta
  // Verify FastPass / push / TOTP all need user-side interaction inside
  // Playwright's Chromium, which doesn't have Okta Verify installed).
  // Run headed and let the user sign in by hand. The script waits for the
  // URL to leave /login on the dev origin, then saves the session.

  console.log('');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('👉  A Chromium window has opened at https://dev.app.unitq.com/login');
  console.log('    Please sign in MANUALLY in that window:');
  console.log('      • Use whichever flow you prefer (Google SSO or email/password)');
  console.log(`      • Credentials: ${email}`);
  console.log('      • If Okta asks for an 8-digit code, open the Okta Verify app');
  console.log('        on your phone and enter the code shown for your unitQ account');
  console.log('    The script will auto-detect when you reach the alerts page');
  console.log('    and save the session for reuse. You have 5 minutes.');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('');

  // Wait until we're back on the dev origin and off the login route.
  await page.waitForURL(
    (url) => url.hostname.includes('dev.app.unitq.com') && !url.pathname.includes('/login'),
    { timeout: 300_000 },
  );

  // Tenant switching — may or may not be wired up on the new UI; do it
  // best-effort so we don't fail setup if it isn't present.
  try {
    const switcher = new TenantSwitcher(page);
    await switcher.tenantNameLabel.waitFor({ state: 'attached', timeout: 8_000 });

    const initialTenant = await switcher.getCurrentTenant();
    console.log(`🔎  Initial tenant after login (new UI): "${initialTenant}"`);

    if (initialTenant.toLowerCase() !== tenant.toLowerCase()) {
      console.log(`🔄  Switching tenant from "${initialTenant}" → "${tenant}"…`);
      await switcher.selectTenant(tenant);
    }

    const finalTenant = await switcher.getCurrentTenant();
    expect(finalTenant.toLowerCase()).toBe(tenant.toLowerCase());
    console.log(`🏢  Confirmed tenant (new UI): "${finalTenant}"`);
  } catch (err) {
    console.log(`ℹ️  Skipping tenant switch on new UI (selector not found) — continuing.`);
  }

  // Land on the Alerts page so we know the session is good before saving
  await page.goto(`${NEWUI_BASE}/#/alerts`);
  await page.locator('input[type="checkbox"][aria-label="Select all"]')
    .or(page.getByText(/catch issues early/i))
    .or(page.getByRole('button', { name: 'Status', exact: true }))
    .first()
    .waitFor({ timeout: 30_000 });

  await page.context().storageState({ path: NEWUI_AUTH_STATE_PATH });
  console.log(`✅  New UI session saved → ${NEWUI_AUTH_STATE_PATH}`);
});
