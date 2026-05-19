import { Page } from '@playwright/test';

export function randomEmail(): string {
  return `test+${Date.now()}@example.com`;
}

export function randomString(length = 8): string {
  return Math.random().toString(36).substring(2, 2 + length);
}

export async function waitForToast(page: Page, text: string) {
  await page.locator('[data-testid="toast"]').filter({ hasText: text }).waitFor();
}
