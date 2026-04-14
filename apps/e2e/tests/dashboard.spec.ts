import { test, expect } from '../fixtures/test-fixtures';

test.describe('Crypto Dashboard — Core Functionality', () => {
  test.beforeEach(async ({ dashboardPage }) => {
    await dashboardPage.goto();
  });

  test('should load the dashboard with correct title and structure', async ({ dashboardPage }) => {
    // Title and subtitle
    await expect(dashboardPage.title).toHaveText('Crypto Dashboard');
    await expect(dashboardPage.subtitle).toBeVisible();

    // All three currency pair cards should be present
    await expect(dashboardPage.ethUsdcCard).toBeVisible();
    await expect(dashboardPage.ethUsdtCard).toBeVisible();
    await expect(dashboardPage.ethBtcCard).toBeVisible();

    // Status indicators should be present
    await expect(dashboardPage.page.locator('text=Finnhub')).toBeVisible();
    await expect(dashboardPage.page.locator('text=Stream')).toBeVisible();
  });

  test('should display all three currency pair labels', async ({ dashboardPage }) => {
    await expect(dashboardPage.page.locator('text=ETH / USDC')).toBeVisible();
    await expect(dashboardPage.page.locator('text=ETH / USDT')).toBeVisible();
    await expect(dashboardPage.page.locator('text=ETH / BTC')).toBeVisible();
  });

  test('should show correct pair denominator labels (USDC, USDT, BTC)', async ({ dashboardPage }) => {
    await expect(dashboardPage.page.locator('text=USDC').first()).toBeVisible();
    await expect(dashboardPage.page.locator('text=USDT').first()).toBeVisible();
    await expect(dashboardPage.page.locator('text=BTC').first()).toBeVisible();
  });

  test('should render three chart containers', async ({ dashboardPage }) => {
    // Each pair should have a chart with "Live Chart" label
    const chartLabels = dashboardPage.page.locator('text=Live Chart');
    await expect(chartLabels).toHaveCount(3);
  });

  test('should have a dark theme background', async ({ dashboardPage }) => {
    const bgColor = await dashboardPage.page.evaluate(() => {
      return window.getComputedStyle(document.body).backgroundColor;
    });
    // Dark theme: #0d1117 = rgb(13, 17, 23)
    expect(bgColor).toBe('rgb(13, 17, 23)');
  });

  test('should take a full-page screenshot of the dashboard', async ({ dashboardPage }) => {
    // Wait a bit for initial render
    await dashboardPage.page.waitForTimeout(2000);
    await dashboardPage.takeFullScreenshot('dashboard-initial');
  });
});
