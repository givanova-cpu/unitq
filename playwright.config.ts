import { defineConfig, devices } from '@playwright/test';
import path from 'path';

// Path where the authenticated Okta session is stored (saved once by auth-setup)
const AUTH_STATE       = path.resolve(__dirname, '.auth/user.json');
const AUTH_STATE_NEWUI = path.resolve(__dirname, '.auth/user-newui.json');

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [
    ['html', { outputFolder: 'reports/html', open: 'never' }],
    ['list'],
  ],

  use: {
    baseURL: process.env.BASE_URL || 'https://qa.monitor.unitq.com',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    // ── 1. Auth setup — runs once, saves Okta session to .auth/user.json ──────
    // All other projects reuse this session via storageState; no re-login needed.
    {
      name: 'auth-setup',
      testDir: './fixtures',
      testMatch: 'auth.setup.ts',
      use: { ...devices['Desktop Chrome'] },
    },

    // ── 2. Main UI tests — Chromium with the saved session ────────────────────
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        storageState: AUTH_STATE,   // reuse the Okta session — no re-login
      },
      dependencies: ['auth-setup'],
      testIgnore: [
        '**/tests/auth/**',      // login-form tests run in their own project
        '**/*newui*.spec.ts',    // new-UI specs run in chromium-newui
      ],
    },

    // ── 3. Auth setup for the new beta UI ─────────────────────────────────────
    // Runs headed so the user can approve the Okta Verify push on their phone
    // during initial login. Subsequent runs reuse the saved session silently.
    {
      name: 'auth-setup-newui',
      testDir: './fixtures',
      testMatch: 'auth-newui.setup.ts',
      use: { ...devices['Desktop Chrome'], headless: false },
    },

    // ── 4. New beta UI tests ───────────────────────────────────────────────────
    {
      name: 'chromium-newui',
      testMatch: '**/*newui*.spec.ts',
      use: {
        ...devices['Desktop Chrome'],
        storageState: AUTH_STATE_NEWUI,
        baseURL: 'https://dev.app.unitq.com',
      },
      dependencies: ['auth-setup-newui'],
    },

    // ── 5. Login-form tests — tests the Okta login UI itself (no stored session)
    {
      name: 'login-tests',
      testMatch: '**/tests/auth/**',
      use: { ...devices['Desktop Chrome'] },
    },

    // ── 6. API tests ──────────────────────────────────────────────────────────
    {
      name: 'api',
      testMatch: '**/tests/api/**',
      use: { ...devices['Desktop Chrome'] },
    },
  ],

  outputDir: 'reports/test-results',
});
