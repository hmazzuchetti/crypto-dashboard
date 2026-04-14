import { Test, TestingModule } from '@nestjs/testing';
import { RatesService } from '../src/modules/rates/rates.service';
import { FinnhubService } from '../src/modules/rates/finnhub.service';
import { SSEService } from '../src/modules/rates/sse.service';
import { HourlyAverageService } from '../src/modules/rates/hourly-average.service';
import {
  CurrencyPair,
  ConnectionStatus,
  SSEEventType,
} from '@crypto-dashboard/shared-types';
import type { RateUpdate, HourlyAverage } from '@crypto-dashboard/shared-types';
import { Subject } from 'rxjs';

describe('RatesService', () => {
  let service: RatesService;
  let rateSubject: Subject<RateUpdate>;
  let mockFinnhub: Partial<FinnhubService>;
  let mockSSE: Partial<SSEService>;
  let mockHourlyAverage: Partial<HourlyAverageService>;

  beforeEach(async () => {
    rateSubject = new Subject<RateUpdate>();

    mockFinnhub = {
      getRateStream: jest.fn().mockReturnValue(rateSubject.asObservable()),
      getConnectionStatus: jest.fn().mockReturnValue(ConnectionStatus.CONNECTED),
      onStatusChange: jest.fn(),
    };

    mockSSE = {
      broadcast: jest.fn(),
    };

    mockHourlyAverage = {
      processRate: jest.fn(),
      persistHourlyAverage: jest.fn().mockResolvedValue(null),
      getRecentAverages: jest.fn().mockResolvedValue([]),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RatesService,
        { provide: FinnhubService, useValue: mockFinnhub },
        { provide: SSEService, useValue: mockSSE },
        { provide: HourlyAverageService, useValue: mockHourlyAverage },
      ],
    }).compile();

    service = module.get<RatesService>(RatesService);
  });

  afterEach(() => {
    service.onModuleDestroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('onModuleInit', () => {
    it('should subscribe to rate stream', () => {
      service.onModuleInit();
      expect(mockFinnhub.getRateStream).toHaveBeenCalled();
    });

    it('should register status change callback', () => {
      service.onModuleInit();
      expect(mockFinnhub.onStatusChange).toHaveBeenCalledWith(expect.any(Function));
    });
  });

  describe('rate update handling', () => {
    beforeEach(() => {
      service.onModuleInit();
    });

    it('should store latest rate when update received', () => {
      const update: RateUpdate = {
        pair: CurrencyPair.ETH_USDC,
        price: 2345.67,
        timestamp: Date.now(),
      };

      rateSubject.next(update);

      const rates = service.getLatestRates();
      expect(rates.get(CurrencyPair.ETH_USDC)).toEqual(update);
    });

    it('should accumulate price history', () => {
      const update: RateUpdate = {
        pair: CurrencyPair.ETH_USDT,
        price: 2340,
        timestamp: Date.now(),
      };

      rateSubject.next(update);
      rateSubject.next({ ...update, price: 2341 });
      rateSubject.next({ ...update, price: 2342 });

      const history = service.getPriceHistory(CurrencyPair.ETH_USDT);
      expect(history).toHaveLength(3);
      expect(history[2].price).toBe(2342);
    });

    it('should cap history at 500 points', () => {
      for (let i = 0; i < 510; i++) {
        rateSubject.next({
          pair: CurrencyPair.ETH_USDC,
          price: 2000 + i,
          timestamp: Date.now() + i,
        });
      }

      const history = service.getPriceHistory(CurrencyPair.ETH_USDC);
      expect(history).toHaveLength(500);
      expect(history[0].price).toBe(2010); // first 10 shifted out
    });

    it('should process rate for hourly average', () => {
      const update: RateUpdate = {
        pair: CurrencyPair.ETH_USDC,
        price: 2345,
        timestamp: Date.now(),
      };

      rateSubject.next(update);
      expect(mockHourlyAverage.processRate).toHaveBeenCalledWith(update);
    });

    it('should broadcast rate update to SSE clients', () => {
      const update: RateUpdate = {
        pair: CurrencyPair.ETH_BTC,
        price: 0.0315,
        timestamp: Date.now(),
      };

      rateSubject.next(update);
      expect(mockSSE.broadcast).toHaveBeenCalledWith(SSEEventType.RATE_UPDATE, update);
    });
  });

  describe('getInitialState', () => {
    beforeEach(() => {
      service.onModuleInit();
    });

    it('should return null rates when no data', async () => {
      const state = await service.getInitialState();
      expect(state.rates[CurrencyPair.ETH_USDC]).toBeNull();
      expect(state.rates[CurrencyPair.ETH_USDT]).toBeNull();
      expect(state.rates[CurrencyPair.ETH_BTC]).toBeNull();
    });

    it('should return latest rates after updates', async () => {
      rateSubject.next({
        pair: CurrencyPair.ETH_USDC,
        price: 2345,
        timestamp: Date.now(),
      });

      const state = await service.getInitialState();
      expect(state.rates[CurrencyPair.ETH_USDC]?.price).toBe(2345);
    });

    it('should include connection status', async () => {
      const state = await service.getInitialState();
      expect(state.connectionStatus).toBe(ConnectionStatus.CONNECTED);
    });

    it('should fetch recent hourly averages for each pair', async () => {
      await service.getInitialState();
      expect(mockHourlyAverage.getRecentAverages).toHaveBeenCalledTimes(3); // one per pair
    });
  });

  describe('connection status forwarding', () => {
    it('should broadcast status changes to SSE clients', () => {
      service.onModuleInit();

      // Get the callback that was registered
      const statusCallback = (mockFinnhub.onStatusChange as jest.Mock).mock.calls[0][0];

      // Simulate status change
      statusCallback(ConnectionStatus.RECONNECTING);

      expect(mockSSE.broadcast).toHaveBeenCalledWith(SSEEventType.CONNECTION_STATUS, {
        status: ConnectionStatus.RECONNECTING,
      });
    });
  });

  describe('getConnectionStatus', () => {
    it('should delegate to finnhub service', () => {
      expect(service.getConnectionStatus()).toBe(ConnectionStatus.CONNECTED);
      expect(mockFinnhub.getConnectionStatus).toHaveBeenCalled();
    });
  });

  describe('getPriceHistory', () => {
    it('should return empty array for unknown pair', () => {
      const history = service.getPriceHistory('UNKNOWN' as CurrencyPair);
      expect(history).toEqual([]);
    });
  });
});
