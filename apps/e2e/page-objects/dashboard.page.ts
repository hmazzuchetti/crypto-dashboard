import { Page, Locator, expect } from '@playwright/test';

/**
 * Page Object Model for the Crypto Dashboard
 * Encapsulates all selectors and common interactions
 */
export class DashboardPage {
  readonly page: Page;

  // Header
  readonly title: Locator;
  readonly subtitle: Locator;
  readonly finnhubStatus: Locator;
  readonly streamStatus: Locator;

  // Price cards
  readonly priceCards: Locator;
  readonly ethUsdcCard: Locator;
  readonly ethUsdtCard: Locator;
  readonly ethBtcCard: Locator;

  // Charts
  readonly charts: Locator;

  // Connection error banner
  readonly errorBanner: Locator;

  constructor(page: Page) {
    this.page = page;

    // Header elements
    this.title = page.locator('h1');
    this.subtitle = page.locator('text=Real-time ETH exchange rates');
    this.finnhubStatus = page.locator('text=Finnhub').locator('..');
    this.streamStatus = page.locator('text=Stream').locator('..');

    // Price cards — located by pair label text
    this.priceCards = page.locator('[style*="border-radius: 12px"]');
    this.ethUsdcCard = page.locator('text=ETH / USDC').locator('xpath=ancestor::div[contains(@style, "border-radius")]');
    this.ethUsdtCard = page.locator('text=ETH / USDT').locator('xpath=ancestor::div[contains(@style, "border-radius")]');
    this.ethBtcCard = page.locator('text=ETH / BTC').locator('xpath=ancestor::div[contains(@style, "border-radius")]');

    // Charts — lightweight-charts creates canvas elements
    this.charts = page.locator('canvas');

    // Error banner
    this.errorBanner = page.locator('text=Unable to connect to the server');
  }

  async goto() {
    await this.page.goto('/');
  }

  async waitForConnection(timeout = 15000) {
    // Wait for at least one "Connected" status text to appear
    await this.page.locator('text=Connected').first().waitFor({ timeout });
  }

  async waitForPriceData(timeout = 20000) {
    // Wait until we see a price value (not "--") in any card
    // Prices display as numbers like "$2,376.65" or "0.031930"
    await this.page.waitForFunction(
      () => {
        const spans = document.querySelectorAll('span');
        return Array.from(spans).some(
          (s) => s.textContent && /\d+[.,]\d+/.test(s.textContent) && s.style.fontFamily?.includes('mono'),
        );
      },
      { timeout },
    );
  }

  async getCardPrice(cardLocator: Locator): Promise<string> {
    // The price text is the large monospace span inside the card
    const priceEl = cardLocator.locator('span[style*="monospace"]').first();
    return (await priceEl.textContent()) || '--';
  }

  async getLastUpdateText(cardLocator: Locator): Promise<string> {
    const timestamp = cardLocator.locator('text=Last update').first();
    return (await timestamp.textContent()) || 'No data yet';
  }

  async getStatusText(label: string): Promise<string> {
    const container = this.page.locator(`text=${label}`).locator('..');
    const statusSpan = container.locator('span', { hasText: /(Connected|Connecting|Disconnected|Reconnecting)/ });
    return (await statusSpan.textContent()) || 'unknown';
  }

  async getChartCount(): Promise<number> {
    return this.charts.count();
  }

  async takeFullScreenshot(name: string): Promise<Buffer> {
    return this.page.screenshot({
      path: `screenshots/${name}.png`,
      fullPage: true,
    });
  }
}
