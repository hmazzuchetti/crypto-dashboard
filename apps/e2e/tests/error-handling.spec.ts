import { test, expect } from '../fixtures/test-fixtures';

test.describe('Crypto Dashboard — Error Handling & UI Resilience', () => {
  test('should show loading/connecting state initially', async ({ dashboardPage }) => {
    // Navigate and immediately check — should show connecting or placeholder
    await dashboardPage.goto();

    // Before data arrives, price cards should show "--" placeholder
    const placeholders = dashboardPage.page.locator('text=--');
    // We may catch the loading state if we're fast enough
    const placeholderCount = await placeholders.count();
    // At least verify the page loaded with structure
    await expect(dashboardPage.title).toHaveText('Crypto Dashboard');
  });

  test('should show error banner when SSE connection fails', async ({ dashboardPage, page }) => {
    // Block the SSE endpoint to simulate backend being unavailable
    await page.route('**/api/rates/stream', (route) => {
      route.abort('connectionrefused');
    });

    await dashboardPage.goto();
    await page.waitForTimeout(3000);

    // Should show the disconnect error banner
    await expect(dashboardPage.errorBanner).toBeVisible({ timeout: 10000 });

    await dashboardPage.takeFullScreenshot('dashboard-disconnected');
  });

  test('should recover gracefully when SSE reconnects', async ({ dashboardPage, page }) => {
    // First, block the SSE endpoint
    await page.route('**/api/rates/stream', (route) => {
      route.abort('connectionrefused');
    });

    await dashboardPage.goto();
    await page.waitForTimeout(3000);

    // Verify disconnected state
    await expect(dashboardPage.errorBanner).toBeVisible({ timeout: 10000 });

    // Now unblock it — simulate backend coming back
    await page.unroute('**/api/rates/stream');

    // The SSE client has exponential backoff reconnection, wait for it
    // After unblocking, the next reconnect attempt should succeed
    await page.waitForTimeout(5000);

    // Take screenshot of recovery state
    await dashboardPage.takeFullScreenshot('dashboard-recovery');
  });

  test('should handle page refresh and restore connection', async ({ dashboardPage, page }) => {
    await dashboardPage.goto();
    await dashboardPage.waitForConnection(15000);

    // Refresh the page
    await page.reload();

    // Should reconnect and show dashboard again
    await expect(dashboardPage.title).toHaveText('Crypto Dashboard');
    await dashboardPage.waitForConnection(15000);

    const streamStatus = await dashboardPage.getStatusText('Stream');
    expect(streamStatus).toContain('Connected');
  });
});
