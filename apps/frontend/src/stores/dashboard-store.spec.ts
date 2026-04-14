import { describe, it, expect, beforeEach } from 'vitest';
import { useDashboardStore } from './dashboard-store';
import { CurrencyPair, ConnectionStatus } from '@crypto-dashboard/shared-types';
import type { RateUpdate, HourlyAverage } from '@crypto-dashboard/shared-types';

describe('DashboardStore', () => {
  beforeEach(() => {
    // Reset store to initial state
    useDashboardStore.setState({
      rates: {
        [CurrencyPair.ETH_USDC]: null,
        [CurrencyPair.ETH_USDT]: null,
        [CurrencyPair.ETH_BTC]: null,
      },
      priceHistory: {
        [CurrencyPair.ETH_USDC]: [],
        [CurrencyPair.ETH_USDT]: [],
        [CurrencyPair.ETH_BTC]: [],
      },
      hourlyAverages: {
        [CurrencyPair.ETH_USDC]: [],
        [CurrencyPair.ETH_USDT]: [],
        [CurrencyPair.ETH_BTC]: [],
      },
      finnhubStatus: ConnectionStatus.DISCONNECTED,
      clientStatus: 'disconnected',
    });
  });

  describe('initial state', () => {
    it('should start with null rates for all pairs', () => {
      const state = useDashboardStore.getState();
      expect(state.rates[CurrencyPair.ETH_USDC]).toBeNull();
      expect(state.rates[CurrencyPair.ETH_USDT]).toBeNull();
      expect(state.rates[CurrencyPair.ETH_BTC]).toBeNull();
    });

    it('should start with empty price history', () => {
      const state = useDashboardStore.getState();
      expect(state.priceHistory[CurrencyPair.ETH_USDC]).toEqual([]);
      expect(state.priceHistory[CurrencyPair.ETH_USDT]).toEqual([]);
      expect(state.priceHistory[CurrencyPair.ETH_BTC]).toEqual([]);
    });

    it('should start disconnected', () => {
      const state = useDashboardStore.getState();
      expect(state.finnhubStatus).toBe(ConnectionStatus.DISCONNECTED);
      expect(state.clientStatus).toBe('disconnected');
    });
  });

  describe('setRate', () => {
    it('should update the latest rate for a pair', () => {
      const update: RateUpdate = {
        pair: CurrencyPair.ETH_USDC,
        price: 2345.67,
        timestamp: Date.now(),
      };

      useDashboardStore.getState().setRate(update);
      const state = useDashboardStore.getState();

      expect(state.rates[CurrencyPair.ETH_USDC]).toEqual(update);
      expect(state.rates[CurrencyPair.ETH_USDT]).toBeNull(); // others unchanged
    });

    it('should add to price history', () => {
      const update: RateUpdate = {
        pair: CurrencyPair.ETH_USDT,
        price: 2340.0,
        timestamp: 1700000000000,
      };

      useDashboardStore.getState().setRate(update);
      const state = useDashboardStore.getState();

      expect(state.priceHistory[CurrencyPair.ETH_USDT]).toHaveLength(1);
      expect(state.priceHistory[CurrencyPair.ETH_USDT][0]).toEqual({
        time: 1700000000, // timestamp / 1000 floored
        value: 2340.0,
      });
    });

    it('should cap price history at 300 points', () => {
      const { setRate } = useDashboardStore.getState();

      // Push 310 updates
      for (let i = 0; i < 310; i++) {
        setRate({
          pair: CurrencyPair.ETH_USDC,
          price: 2000 + i,
          timestamp: (1700000000 + i) * 1000,
        });
      }

      const history = useDashboardStore.getState().priceHistory[CurrencyPair.ETH_USDC];
      expect(history.length).toBe(300);
      // First item should be the 11th update (index 10), since first 10 were shifted out
      expect(history[0].value).toBe(2010);
      expect(history[299].value).toBe(2309);
    });
  });

  describe('setHourlyAverage', () => {
    const makeAvg = (pair: CurrencyPair, hourStart: string, avg: number): HourlyAverage => ({
      pair,
      averagePrice: avg,
      high: avg + 10,
      low: avg - 10,
      tradeCount: 100,
      hourStart,
    });

    it('should add a new hourly average', () => {
      const avg = makeAvg(CurrencyPair.ETH_USDC, '2024-01-01T10:00:00.000Z', 2345);
      useDashboardStore.getState().setHourlyAverage(avg);

      const state = useDashboardStore.getState();
      expect(state.hourlyAverages[CurrencyPair.ETH_USDC]).toHaveLength(1);
      expect(state.hourlyAverages[CurrencyPair.ETH_USDC][0]).toEqual(avg);
    });

    it('should replace existing average for same hour', () => {
      const { setHourlyAverage } = useDashboardStore.getState();

      const avg1 = makeAvg(CurrencyPair.ETH_USDC, '2024-01-01T10:00:00.000Z', 2345);
      const avg2 = makeAvg(CurrencyPair.ETH_USDC, '2024-01-01T10:00:00.000Z', 2350);

      setHourlyAverage(avg1);
      setHourlyAverage(avg2);

      const averages = useDashboardStore.getState().hourlyAverages[CurrencyPair.ETH_USDC];
      expect(averages).toHaveLength(1);
      expect(averages[0].averagePrice).toBe(2350);
    });

    it('should append for different hours', () => {
      const { setHourlyAverage } = useDashboardStore.getState();

      setHourlyAverage(makeAvg(CurrencyPair.ETH_USDC, '2024-01-01T10:00:00.000Z', 2345));
      setHourlyAverage(makeAvg(CurrencyPair.ETH_USDC, '2024-01-01T11:00:00.000Z', 2350));

      const averages = useDashboardStore.getState().hourlyAverages[CurrencyPair.ETH_USDC];
      expect(averages).toHaveLength(2);
    });
  });

  describe('connection status', () => {
    it('should update finnhub status', () => {
      useDashboardStore.getState().setFinnhubStatus(ConnectionStatus.CONNECTED);
      expect(useDashboardStore.getState().finnhubStatus).toBe(ConnectionStatus.CONNECTED);
    });

    it('should update client status', () => {
      useDashboardStore.getState().setClientStatus('connected');
      expect(useDashboardStore.getState().clientStatus).toBe('connected');
    });
  });

  describe('setInitialState', () => {
    it('should hydrate rates and hourly averages', () => {
      const rates = {
        [CurrencyPair.ETH_USDC]: {
          pair: CurrencyPair.ETH_USDC,
          price: 2345,
          timestamp: Date.now(),
        },
        [CurrencyPair.ETH_USDT]: null,
        [CurrencyPair.ETH_BTC]: null,
      } as Record<CurrencyPair, RateUpdate | null>;

      const averages = {
        [CurrencyPair.ETH_USDC]: [
          {
            pair: CurrencyPair.ETH_USDC,
            averagePrice: 2340,
            high: 2380,
            low: 2300,
            tradeCount: 500,
            hourStart: '2024-01-01T10:00:00.000Z',
          },
        ],
        [CurrencyPair.ETH_USDT]: [],
        [CurrencyPair.ETH_BTC]: [],
      } as Record<CurrencyPair, HourlyAverage[]>;

      useDashboardStore.getState().setInitialState(rates, averages);
      const state = useDashboardStore.getState();

      expect(state.rates[CurrencyPair.ETH_USDC]?.price).toBe(2345);
      expect(state.hourlyAverages[CurrencyPair.ETH_USDC]).toHaveLength(1);
    });
  });
});
