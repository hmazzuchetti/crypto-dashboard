import {
  Injectable,
  Logger,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Subject, Observable } from 'rxjs';
import * as WebSocket from 'ws';
import {
  RateUpdate,
  CurrencyPair,
  ConnectionStatus,
} from '@crypto-dashboard/shared-types';

// Finnhub symbol mapping for crypto
// Finnhub uses BINANCE: prefix for crypto pairs
const SYMBOL_MAP: Record<string, CurrencyPair> = {
  'BINANCE:ETHUSDC': CurrencyPair.ETH_USDC,
  'BINANCE:ETHUSDT': CurrencyPair.ETH_USDT,
  'BINANCE:ETHBTC': CurrencyPair.ETH_BTC,
};

const SYMBOLS = Object.keys(SYMBOL_MAP);

@Injectable()
export class FinnhubService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(FinnhubService.name);
  private ws: WebSocket | null = null;
  private readonly rateSubject = new Subject<RateUpdate>();
  private connectionStatus: ConnectionStatus = ConnectionStatus.DISCONNECTED;
  private statusCallbacks: Array<(status: ConnectionStatus) => void> = [];
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 10;
  private reconnectTimeout: NodeJS.Timeout | null = null;
  private pingInterval: NodeJS.Timeout | null = null;

  constructor(private readonly configService: ConfigService) {}

  onModuleInit() {
    this.connect();
  }

  onModuleDestroy() {
    this.disconnect();
  }

  connect(): void {
    const apiKey = this.configService.get<string>('FINNHUB_API_KEY');
    if (!apiKey || apiKey === 'your_api_key_here') {
      this.logger.warn(
        'FINNHUB_API_KEY not configured — running without live data. Set it in .env file.',
      );
      this.setStatus(ConnectionStatus.DISCONNECTED);
      return;
    }

    this.setStatus(ConnectionStatus.CONNECTING);
    this.logger.log('Connecting to Finnhub WebSocket...');

    try {
      this.ws = new WebSocket(`wss://ws.finnhub.io?token=${apiKey}`);

      this.ws.on('open', () => {
        this.logger.log('Connected to Finnhub WebSocket');
        this.reconnectAttempts = 0;
        this.setStatus(ConnectionStatus.CONNECTED);

        // Subscribe to all symbols
        for (const symbol of SYMBOLS) {
          this.ws?.send(JSON.stringify({ type: 'subscribe', symbol }));
          this.logger.log(`Subscribed to ${symbol}`);
        }

        // Start ping interval to keep connection alive
        this.startPing();
      });

      this.ws.on('message', (data: WebSocket.Data) => {
        try {
          const message = JSON.parse(data.toString());
          if (message.type === 'trade' && message.data) {
            for (const trade of message.data) {
              const pair = SYMBOL_MAP[trade.s];
              if (pair) {
                this.rateSubject.next({
                  pair,
                  price: trade.p,
                  volume: trade.v,
                  timestamp: trade.t,
                });
              }
            }
          }
        } catch (err) {
          this.logger.error('Error parsing Finnhub message', err);
        }
      });

      this.ws.on('error', (err) => {
        this.logger.error('Finnhub WebSocket error', err.message);
      });

      this.ws.on('close', (code, reason) => {
        this.logger.warn(
          `Finnhub WebSocket closed: ${code} ${reason.toString()}`,
        );
        this.stopPing();
        this.setStatus(ConnectionStatus.DISCONNECTED);
        this.scheduleReconnect();
      });
    } catch (err) {
      this.logger.error('Failed to create WebSocket connection', err);
      this.setStatus(ConnectionStatus.DISCONNECTED);
      this.scheduleReconnect();
    }
  }

  disconnect(): void {
    this.logger.log('Disconnecting from Finnhub...');
    this.stopPing();

    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }

    if (this.ws) {
      // Unsubscribe before closing
      for (const symbol of SYMBOLS) {
        try {
          this.ws.send(JSON.stringify({ type: 'unsubscribe', symbol }));
        } catch {
          // ignore errors during shutdown
        }
      }
      this.ws.close();
      this.ws = null;
    }

    this.setStatus(ConnectionStatus.DISCONNECTED);
  }

  getRateStream(): Observable<RateUpdate> {
    return this.rateSubject.asObservable();
  }

  getConnectionStatus(): ConnectionStatus {
    return this.connectionStatus;
  }

  onStatusChange(callback: (status: ConnectionStatus) => void): void {
    this.statusCallbacks.push(callback);
  }

  private setStatus(status: ConnectionStatus): void {
    this.connectionStatus = status;
    for (const cb of this.statusCallbacks) {
      cb(status);
    }
  }

  private scheduleReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      this.logger.error(
        `Max reconnection attempts (${this.maxReconnectAttempts}) reached. Giving up.`,
      );
      return;
    }

    this.reconnectAttempts++;
    // Exponential backoff with jitter: base * 2^attempt + random jitter
    const baseDelay = 1000;
    const delay =
      baseDelay * Math.pow(2, this.reconnectAttempts) +
      Math.random() * 1000;

    this.logger.log(
      `Reconnecting in ${Math.round(delay / 1000)}s (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`,
    );
    this.setStatus(ConnectionStatus.RECONNECTING);

    this.reconnectTimeout = setTimeout(() => {
      this.connect();
    }, delay);
  }

  private startPing(): void {
    this.pingInterval = setInterval(() => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        this.ws.ping();
      }
    }, 30000);
  }

  private stopPing(): void {
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
  }
}
