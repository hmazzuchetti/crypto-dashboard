import { test as base } from '@playwright/test';
import { DashboardPage } from '../page-objects/dashboard.page';

/**
 * Custom test fixtures extending Playwright's base test
 * Provides pre-configured page objects for all tests
 */
type DashboardFixtures = {
  dashboardPage: DashboardPage;
};

export const test = base.extend<DashboardFixtures>({
  dashboardPage: async ({ page }, use) => {
    const dashboardPage = new DashboardPage(page);
    await use(dashboardPage);
  },
});

export { expect } from '@playwright/test';
