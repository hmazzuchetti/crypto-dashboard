import { test, expect } from '../fixtures/test-fixtures';

test.describe('Crypto Dashboard — Full Walkthrough', () => {
  test.setTimeout(60000);

  test('walkthrough: load → connect → live data → charts', async ({ dashboardPage, page }) => {
    // 1. Set a nice viewport
    await page.setViewportSize({ width: 1440, height: 900 });

    // 2. Navigate to dashboard
    await dashboardPage.goto();
    await page.waitForTimeout(1000);

    // Screenshot 1: Initial load
    await dashboardPage.takeFullScreenshot('walkthrough-01-initial');

    // 3. Wait for SSE stream to connect
    try {
      await dashboardPage.waitForConnection(10000);
      await page.waitForTimeout(1000);
    } catch {
      // Continue even if connection check times out
    }

    // Screenshot 2: Connected state
    await dashboardPage.takeFullScreenshot('walkthrough-02-connected');

    // 4. Wait for live price data to appear
    try {
      await dashboardPage.waitForPriceData(15000);
      await page.waitForTimeout(2000); // Let a few ticks come in
    } catch {
      // Continue even without live data
    }

    // Screenshot 3: Live prices
    await dashboardPage.takeFullScreenshot('walkthrough-03-live-prices');

    // 5. Wait more for charts to populate
    await page.waitForTimeout(5000);

    // Screenshot 4: Full dashboard with charts
    await dashboardPage.takeFullScreenshot('walkthrough-04-full-dashboard');

    // 6. Check mobile view
    await page.setViewportSize({ width: 375, height: 812 });
    await page.waitForTimeout(1000);
    await dashboardPage.takeFullScreenshot('walkthrough-05-mobile');

    // 7. Back to desktop for final beauty shot
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(1000);

    // Final screenshot
    await dashboardPage.takeFullScreenshot('walkthrough-06-final');

    // Verify at least the structure is there
    await expect(dashboardPage.title).toHaveText('Crypto Dashboard');
    await expect(dashboardPage.ethUsdcCard).toBeVisible();
    await expect(dashboardPage.ethUsdtCard).toBeVisible();
    await expect(dashboardPage.ethBtcCard).toBeVisible();
  });
});
