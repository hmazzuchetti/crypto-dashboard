import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { HourlyAverageEntity } from './entities/hourly-average.entity';
import {
  CurrencyPair,
  RateUpdate,
  HourlyAverage,
} from '@crypto-dashboard/shared-types';

interface HourBucket {
  sum: number;
  count: number;
  high: number;
  low: number;
  hourStart: string;
}

@Injectable()
export class HourlyAverageService {
  private readonly logger = new Logger(HourlyAverageService.name);
  private buckets: Map<string, HourBucket> = new Map();

  constructor(
    @InjectRepository(HourlyAverageEntity)
    private readonly repo: Repository<HourlyAverageEntity>,
  ) {}

  /**
   * Process an incoming rate update — accumulate into the current hour bucket
   */
  processRate(update: RateUpdate): void {
    const hourStart = this.getHourStart(update.timestamp);
    const key = `${update.pair}:${hourStart}`;

    let bucket = this.buckets.get(key);
    if (!bucket) {
      bucket = {
        sum: 0,
        count: 0,
        high: -Infinity,
        low: Infinity,
        hourStart,
      };
      this.buckets.set(key, bucket);
    }

    bucket.sum += update.price;
    bucket.count++;
    bucket.high = Math.max(bucket.high, update.price);
    bucket.low = Math.min(bucket.low, update.price);
  }

  /**
   * Persist the current hour bucket and return the average.
   * Called on a timer (e.g., every hour) or when the hour changes.
   */
  async persistHourlyAverage(pair: CurrencyPair): Promise<HourlyAverage | null> {
    const hourStart = this.getHourStart(Date.now());
    const key = `${pair}:${hourStart}`;
    const bucket = this.buckets.get(key);

    if (!bucket || bucket.count === 0) {
      return null;
    }

    const average: HourlyAverage = {
      pair,
      averagePrice: bucket.sum / bucket.count,
      high: bucket.high,
      low: bucket.low,
      tradeCount: bucket.count,
      hourStart: bucket.hourStart,
    };

    // Upsert into database
    try {
      await this.repo.upsert(
        {
          pair,
          averagePrice: average.averagePrice,
          high: average.high,
          low: average.low,
          tradeCount: average.tradeCount,
          hourStart: average.hourStart,
        },
        ['pair', 'hourStart'],
      );
      this.logger.log(
        `Persisted hourly avg for ${pair}: $${average.averagePrice.toFixed(4)} (${average.tradeCount} trades)`,
      );
    } catch (err) {
      this.logger.error(`Failed to persist hourly average for ${pair}`, err);
    }

    return average;
  }

  /**
   * Get recent hourly averages from DB
   */
  async getRecentAverages(
    pair: CurrencyPair,
    hours = 24,
  ): Promise<HourlyAverage[]> {
    const entities = await this.repo.find({
      where: { pair },
      order: { hourStart: 'DESC' },
      take: hours,
    });

    return entities.map((e) => ({
      pair: e.pair as CurrencyPair,
      averagePrice: e.averagePrice,
      high: e.high,
      low: e.low,
      tradeCount: e.tradeCount,
      hourStart: e.hourStart,
    }));
  }

  /**
   * Get the current in-memory bucket for a pair (not yet persisted)
   */
  getCurrentBucket(pair: CurrencyPair): HourlyAverage | null {
    const hourStart = this.getHourStart(Date.now());
    const key = `${pair}:${hourStart}`;
    const bucket = this.buckets.get(key);

    if (!bucket || bucket.count === 0) return null;

    return {
      pair,
      averagePrice: bucket.sum / bucket.count,
      high: bucket.high,
      low: bucket.low,
      tradeCount: bucket.count,
      hourStart: bucket.hourStart,
    };
  }

  private getHourStart(timestampMs: number): string {
    const date = new Date(timestampMs);
    date.setMinutes(0, 0, 0);
    return date.toISOString();
  }
}
