// Currency pairs supported by the dashboard
export enum CurrencyPair {
  ETH_USDC = 'ETH/USDC',
  ETH_USDT = 'ETH/USDT',
  ETH_BTC = 'ETH/BTC',
}

// Raw trade data from Finnhub
export interface FinnhubTrade {
  symbol: string;
  price: number;
  volume: number;
  timestamp: number; // unix ms
}

// Normalized rate update sent to frontend via SSE
export interface RateUpdate {
  pair: CurrencyPair;
  price: number;
  timestamp: number; // unix ms
  volume?: number;
}

// Hourly average persisted in DB and sent to frontend
export interface HourlyAverage {
  pair: CurrencyPair;
  averagePrice: number;
  high: number;
  low: number;
  tradeCount: number;
  hourStart: string; // ISO string
}

// SSE event types
export enum SSEEventType {
  RATE_UPDATE = 'rate-update',
  HOURLY_AVERAGE = 'hourly-average',
  CONNECTION_STATUS = 'connection-status',
  INITIAL_STATE = 'initial-state',
}

// SSE event payload wrapper
export interface SSEEvent<T = unknown> {
  type: SSEEventType;
  data: T;
  timestamp: number;
}

// Connection status
export enum ConnectionStatus {
  CONNECTING = 'connecting',
  CONNECTED = 'connected',
  DISCONNECTED = 'disconnected',
  RECONNECTING = 'reconnecting',
}

// Initial state sent when client connects
export interface InitialState {
  rates: Record<CurrencyPair, RateUpdate | null>;
  hourlyAverages: Record<CurrencyPair, HourlyAverage[]>;
  connectionStatus: ConnectionStatus;
}

// Health check response
export interface HealthCheckResponse {
  status: 'ok' | 'degraded' | 'error';
  finnhub: ConnectionStatus;
  uptime: number;
  timestamp: string;
}

// Price history point for charts
export interface PricePoint {
  time: number; // unix seconds (for lightweight-charts)
  value: number;
}
