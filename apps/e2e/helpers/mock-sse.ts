import { Page } from '@playwright/test';

/**
 * Mock SSE helper for E2E tests.
 *
 * Intercepts the /api/rates/stream endpoint and responds with fake SSE events
 * so tests don't depend on a live Finnhub connection for price data.
 */

export interface MockPriceData {
  pair: string;
  price: number;
  volume: number;
  timestamp: number;
}

const DEFAULT_PRICES: MockPriceData[] = [
  { pair: 'ETH/USDC', price: 2376.65, volume: 1.5, timestamp: Date.now() },
  { pair: 'ETH/USDT', price: 2375.10, volume: 2.3, timestamp: Date.now() },
  { pair: 'ETH/BTC', price: 0.03193, volume: 0.8, timestamp: Date.now() },
];

function buildInitialStateEvent(prices: MockPriceData[]): string {
  const rates: Record<string, any> = {};
  for (const p of prices) {
    rates[p.pair] = {
      pair: p.pair,
      price: p.price,
      volume: p.volume,
      timestamp: p.timestamp,
    };
  }

  const event = {
    type: 'initial-state',
    data: {
      rates,
      hourlyAverages: {
        'ETH/USDC': [],
        'ETH/USDT': [],
        'ETH/BTC': [],
      },
      connectionStatus: 'connected',
    },
    timestamp: Date.now(),
  };

  return `event: initial-state\ndata: ${JSON.stringify(event)}\n\n`;
}

function buildRateUpdateEvent(price: MockPriceData): string {
  const event = {
    type: 'rate-update',
    data: {
      pair: price.pair,
      price: price.price,
      volume: price.volume,
      timestamp: price.timestamp,
    },
    timestamp: Date.now(),
  };

  return `event: rate-update\ndata: ${JSON.stringify(event)}\n\n`;
}

function buildConnectionStatusEvent(status: string): string {
  const event = {
    type: 'connection-status',
    data: { status },
    timestamp: Date.now(),
  };

  return `event: connection-status\ndata: ${JSON.stringify(event)}\n\n`;
}

/**
 * Sets up a mock SSE endpoint that sends initial state with prices,
 * then sends periodic rate updates to simulate live streaming.
 */
export async function setupMockSSE(
  page: Page,
  options: {
    prices?: MockPriceData[];
    sendUpdates?: boolean;
    updateIntervalMs?: number;
  } = {},
): Promise<void> {
  const prices = options.prices || DEFAULT_PRICES;
  const sendUpdates = options.sendUpdates !== false;
  const updateIntervalMs = options.updateIntervalMs || 1000;

  await page.route('**/api/rates/stream', async (route) => {
    const body = buildSSEStream(prices, sendUpdates, updateIntervalMs);

    await route.fulfill({
      status: 200,
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      },
      body,
    });
  });
}

function buildSSEStream(
  prices: MockPriceData[],
  sendUpdates: boolean,
  _updateIntervalMs: number,
): string {
  let body = '';

  // Send initial state
  body += buildInitialStateEvent(prices);

  // Send connection status as connected
  body += buildConnectionStatusEvent('connected');

  // Send individual rate updates for each pair
  if (sendUpdates) {
    for (const price of prices) {
      body += buildRateUpdateEvent(price);
    }

    // Send a second round of updates with slightly different prices
    for (const price of prices) {
      const updatedPrice = {
        ...price,
        price: price.price * (1 + (Math.random() - 0.5) * 0.001),
        timestamp: Date.now() + 1000,
      };
      body += buildRateUpdateEvent(updatedPrice);
    }
  }

  return body;
}

/**
 * Removes the mock SSE route so the real backend can be used again.
 */
export async function removeMockSSE(page: Page): Promise<void> {
  await page.unroute('**/api/rates/stream');
}
