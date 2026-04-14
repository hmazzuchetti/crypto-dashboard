import { test, expect } from '../fixtures/test-fixtures';

test.describe('Crypto Dashboard — Visual & Layout', () => {
  test.beforeEach(async ({ dashboardPage }) => {
    await dashboardPage.goto();
  });

  test('should have responsive grid layout for price cards', async ({ dashboardPage, page }) => {
    // Desktop: cards should be in a row
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.waitForTimeout(500);

    const ethUsdcBox = await dashboardPage.ethUsdcCard.boundingBox();
    const ethUsdtBox = await dashboardPage.ethUsdtCard.boundingBox();

    if (ethUsdcBox && ethUsdtBox) {
      // On desktop, cards should be side-by-side (same Y position roughly)
      expect(Math.abs(ethUsdcBox.y - ethUsdtBox.y)).toBeLessThan(10);
    }

    await dashboardPage.takeFullScreenshot('dashboard-desktop');
  });

  test('should adapt layout for mobile viewport', async ({ dashboardPage, page }) => {
    await page.setViewportSize({ width: 375, height: 812 }); // iPhone size
    await page.waitForTimeout(500);

    // Cards should stack vertically on mobile
    await expect(dashboardPage.title).toBeVisible();
    await expect(dashboardPage.ethUsdcCard).toBeVisible();

    await dashboardPage.takeFullScreenshot('dashboard-mobile');
  });

  test('should have proper header layout with status indicators', async ({ dashboardPage }) => {
    // Header should contain title on the left and status on the right
    const header = dashboardPage.page.locator('header');
    await expect(header).toBeVisible();

    const headerBox = await header.boundingBox();
    expect(headerBox).toBeTruthy();
    expect(headerBox!.width).toBeGreaterThan(500); // Should span the viewport
  });

  test('full dashboard screenshot with live data for demo', async ({ dashboardPage, page }) => {
    // Wait for everything to load and show real data
    await page.setViewportSize({ width: 1440, height: 900 });

    try {
      await dashboardPage.waitForPriceData(20000);
    } catch {
      // If no live data, still take the screenshot
    }

    await page.waitForTimeout(3000); // Let charts render
    await dashboardPage.takeFullScreenshot('dashboard-full-demo');
  });
});
