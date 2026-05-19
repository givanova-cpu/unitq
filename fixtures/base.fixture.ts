import { test as base, BrowserContext } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { AlertsPage } from '../pages/AlertsPage';
import { AlertsPageNewUI } from '../pages/AlertsPageNewUI';
import { ConfigurationDetailsModal } from '../pages/ConfigurationDetailsModal';
import { CreateConfigPage } from '../pages/CreateConfigPage';
import { TenantSwitcher } from '../pages/TenantSwitcher';

type Fixtures = {
  authedPage: ReturnType<BrowserContext['newPage']> extends Promise<infer P> ? P : never;
  loginPage: LoginPage;
  alertsPage: AlertsPage;
  alertsPageNewUI: AlertsPageNewUI;
  configDetailsModal: ConfigurationDetailsModal;
  createConfigPage: CreateConfigPage;
  tenantSwitcher: TenantSwitcher;
};

export const test = base.extend<Fixtures>({
  authedPage: async ({ page }, use) => {
    await use(page);
  },
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  alertsPage: async ({ page }, use) => {
    await use(new AlertsPage(page));
  },
  alertsPageNewUI: async ({ page }, use) => {
    await use(new AlertsPageNewUI(page));
  },
  configDetailsModal: async ({ page }, use) => {
    await use(new ConfigurationDetailsModal(page));
  },
  createConfigPage: async ({ page }, use) => {
    await use(new CreateConfigPage(page));
  },
  tenantSwitcher: async ({ page }, use) => {
    await use(new TenantSwitcher(page));
  },
});

export { expect } from '@playwright/test';
