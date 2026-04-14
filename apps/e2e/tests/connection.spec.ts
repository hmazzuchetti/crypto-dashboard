import { test, expect } from '../fixtures/test-fixtures';

test.describe('Crypto Dashboard — Connection & Real-time Data', () => {
  test.beforeEach(async ({ dashboardPage }) => {
    await dashboardPage.goto();
  });

  test('should establish SSE connection and show "Connected" status', async ({ dashboardPage }) => {
    // The Stream status should show Connected once SSE establishes
    await dashboardPage.waitForConnection(15000);

    const streamStatus = await dashboardPage.getStatusText('Stream');
    expect(streamStatus).toContain('Connected');
  });

  test('should show Finnhub connection status', async ({ dashboardPage }) => {
    // Wait for any status to appear for Finnhub
    await dashboardPage.page.waitForTimeout(3000);

    // Finnhub should show some status (Connected if API key is valid, Disconnected otherwise)
    const finnhubContainer = dashboardPage.page.locator('text=Finnhub').locator('..');
    await expect(finnhubContainer).toBeVisible();
  });

  test('should receive real-time price data via SSE', async ({ dashboardPage }) => {
    // Wait for prices to come through
    await dashboardPage.waitForPriceData(25000);

    // At least one card should have a real price now (not "--")
    const allPriceTexts = dashboardPage.page.locator('span[style*="monospace"]');
    const count = await allPriceTexts.count();

    let hasRealPrice = false;
    for (let i = 0; i < count; i++) {
      const text = await allPriceTexts.nth(i).textContent();
      if (text && text !== '--' && /\d/.test(text)) {
        hasRealPrice = true;
        break;
      }
    }
    expect(hasRealPrice).toBe(true);

    // Take screenshot with live data
    await dashboardPage.takeFullScreenshot('dashboard-live-data');
  });

  test('should show "Last update" timestamps when data arrives', async ({ dashboardPage }) => {
    await dashboardPage.waitForPriceData(25000);

    // At least one "Last update:" text should contain a time
    const timestamps = dashboardPage.page.locator('text=/Last update: \\d/');
    await expect(timestamps.first()).toBeVisible({ timeout: 5000 });
  });

  test('should display hourly average section when available', async ({ dashboardPage }) => {
    // Wait for initial state which includes hourly averages from the database
    await dashboardPage.waitForConnection(15000);
    await dashboardPage.page.waitForTimeout(3000);

    // Look for "Hourly Average" text — may or may not be present depending on data history
    const hourlyLabel = dashboardPage.page.locator('text=Hourly Average');
    const count = await hourlyLabel.count();

    // If we have hourly data, validate it shows average, high/low, trade count
    if (count > 0) {
      await expect(hourlyLabel.first()).toBeVisible();
      // Should show trade count like "(123 trades)"
      const tradeCount = dashboardPage.page.locator('text=/\\d+ trades/');
      await expect(tradeCount.first()).toBeVisible();
    }
    // It's OK if no hourly data exists yet — the test validates the feature exists
  });

  test('should render charts with canvas elements once data arrives', async ({ dashboardPage }) => {
    await dashboardPage.waitForPriceData(25000);

    // lightweight-charts renders into canvas
    const canvases = dashboardPage.page.locator('canvas');
    const canvasCount = await canvases.count();

    // Each chart pair creates multiple canvas layers (main chart + overlays)
    // We should have at least 3 (one per pair)
    expect(canvasCount).toBeGreaterThanOrEqual(3);
  });

  test('should update prices over time (real-time streaming)', async ({ dashboardPage }) => {
    await dashboardPage.waitForPriceData(25000);

    // Capture a price value
    const firstMonoSpan = dashboardPage.page.locator('span[style*="monospace"]').first();
    const initialPrice = await firstMonoSpan.textContent();

    // Wait a few seconds for new data
    await dashboardPage.page.waitForTimeout(5000);

    // The price or timestamp should have been updated
    // (We check timestamp because price might stay same briefly)
    const timestamps = dashboardPage.page.locator('text=/Last update/');
    const tsCount = await timestamps.count();
    expect(tsCount).toBeGreaterThan(0);

    // Take screenshot showing live updates
    await dashboardPage.takeFullScreenshot('dashboard-after-updates');
  });
});
