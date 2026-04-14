import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { Subscription, interval } from 'rxjs';
import { FinnhubService } from './finnhub.service';
import { SSEService } from './sse.service';
import { HourlyAverageService } from './hourly-average.service';
import {
  CurrencyPair,
  RateUpdate,
  SSEEventType,
  ConnectionStatus,
  InitialState,
} from '@crypto-dashboard/shared-types';

@Injectable()
export class RatesService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RatesService.name);
  private rateSubscription: Subscription | null = null;
  private hourlyPersistSubscription: Subscription | null = null;

  // In-memory latest rates
  private latestRates: Map<CurrencyPair, RateUpdate> = new Map();

  // Price history for charts (last N points per pair)
  private priceHistory: Map<CurrencyPair, RateUpdate[]> = new Map();
  private readonly MAX_HISTORY = 500; // points per pair

  constructor(
    private readonly finnhubService: FinnhubService,
    private readonly sseService: SSEService,
    private readonly hourlyAverageService: HourlyAverageService,
  ) {
    // Initialize price history maps
    for (const pair of Object.values(CurrencyPair)) {
      this.priceHistory.set(pair, []);
    }
  }

  onModuleInit() {
    // Subscribe to Finnhub rate stream
    this.rateSubscription = this.finnhubService.getRateStream().subscribe({
      next: (update) => this.handleRateUpdate(update),
      error: (err) => this.logger.error('Rate stream error', err),
    });

    // Forward connection status changes to SSE clients
    this.finnhubService.onStatusChange((status) => {
      this.sseService.broadcast(SSEEventType.CONNECTION_STATUS, { status });
    });

    // Persist hourly averages every 5 minutes (catches within the hour)
    this.hourlyPersistSubscription = interval(5 * 60 * 1000).subscribe(() => {
      this.persistAllAverages();
    });

    this.logger.log('RatesService initialized');
  }

  onModuleDestroy() {
    this.rateSubscription?.unsubscribe();
    this.hourlyPersistSubscription?.unsubscribe();

    // Final persist before shutdown
    this.persistAllAverages();
  }

  private handleRateUpdate(update: RateUpdate): void {
    // Update latest
    this.latestRates.set(update.pair, update);

    // Add to history
    const history = this.priceHistory.get(update.pair);
    if (history) {
      history.push(update);
      if (history.length > this.MAX_HISTORY) {
        history.shift();
      }
    }

    // Accumulate for hourly average
    this.hourlyAverageService.processRate(update);

    // Broadcast to SSE clients
    this.sseService.broadcast(SSEEventType.RATE_UPDATE, update);
  }

  private async persistAllAverages(): Promise<void> {
    for (const pair of Object.values(CurrencyPair)) {
      const avg = await this.hourlyAverageService.persistHourlyAverage(pair);
      if (avg) {
        this.sseService.broadcast(SSEEventType.HOURLY_AVERAGE, avg);
      }
    }
  }

  /**
   * Build the initial state for a newly connected SSE client
   */
  async getInitialState(): Promise<InitialState> {
    const rates = {} as Record<CurrencyPair, RateUpdate | null>;
    const hourlyAverages = {} as Record<CurrencyPair, any[]>;

    for (const pair of Object.values(CurrencyPair)) {
      rates[pair] = this.latestRates.get(pair) || null;
      hourlyAverages[pair] = await this.hourlyAverageService.getRecentAverages(pair, 24);
    }

    return {
      rates,
      hourlyAverages,
      connectionStatus: this.finnhubService.getConnectionStatus(),
    };
  }

  getLatestRates(): Map<CurrencyPair, RateUpdate> {
    return this.latestRates;
  }

  getPriceHistory(pair: CurrencyPair): RateUpdate[] {
    return this.priceHistory.get(pair) || [];
  }

  getConnectionStatus(): ConnectionStatus {
    return this.finnhubService.getConnectionStatus();
  }
}
