import { create } from 'zustand';
import {
  CurrencyPair,
  RateUpdate,
  HourlyAverage,
  ConnectionStatus,
  PricePoint,
} from '@crypto-dashboard/shared-types';

const MAX_PRICE_HISTORY = 300;

interface DashboardState {
  // Latest rates per pair
  rates: Record<CurrencyPair, RateUpdate | null>;

  // Price history for charts
  priceHistory: Record<CurrencyPair, PricePoint[]>;

  // Hourly averages
  hourlyAverages: Record<CurrencyPair, HourlyAverage[]>;

  // Connection states
  finnhubStatus: ConnectionStatus;
  clientStatus: 'connecting' | 'connected' | 'disconnected';

  // Actions
  setRate: (update: RateUpdate) => void;
  setHourlyAverage: (avg: HourlyAverage) => void;
  setFinnhubStatus: (status: ConnectionStatus) => void;
  setClientStatus: (status: 'connecting' | 'connected' | 'disconnected') => void;
  setInitialState: (rates: Record<CurrencyPair, RateUpdate | null>, averages: Record<CurrencyPair, HourlyAverage[]>) => void;
}

export const useDashboardStore = create<DashboardState>((set) => ({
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

  setRate: (update) =>
    set((state) => {
      const history = [...state.priceHistory[update.pair]];
      const newPoint: PricePoint = {
        time: Math.floor(update.timestamp / 1000),
        value: update.price,
      };
      history.push(newPoint);
      if (history.length > MAX_PRICE_HISTORY) {
        history.shift();
      }

      return {
        rates: { ...state.rates, [update.pair]: update },
        priceHistory: { ...state.priceHistory, [update.pair]: history },
      };
    }),

  setHourlyAverage: (avg) =>
    set((state) => {
      const existing = state.hourlyAverages[avg.pair];
      // Replace if same hour, otherwise add
      const idx = existing.findIndex((a) => a.hourStart === avg.hourStart);
      const updated = [...existing];
      if (idx >= 0) {
        updated[idx] = avg;
      } else {
        updated.push(avg);
      }
      return {
        hourlyAverages: { ...state.hourlyAverages, [avg.pair]: updated },
      };
    }),

  setFinnhubStatus: (status) => set({ finnhubStatus: status }),
  setClientStatus: (status) => set({ clientStatus: status }),
  setInitialState: (rates, averages) =>
    set({
      rates,
      hourlyAverages: averages,
    }),
}));
