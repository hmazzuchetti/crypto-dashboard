import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { HourlyAverageService } from '../src/modules/rates/hourly-average.service';
import { HourlyAverageEntity } from '../src/modules/rates/entities/hourly-average.entity';
import { CurrencyPair, RateUpdate } from '@crypto-dashboard/shared-types';

describe('HourlyAverageService', () => {
  let service: HourlyAverageService;
  const mockRepository = {
    upsert: jest.fn().mockResolvedValue(undefined),
    find: jest.fn().mockResolvedValue([]),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HourlyAverageService,
        {
          provide: getRepositoryToken(HourlyAverageEntity),
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get<HourlyAverageService>(HourlyAverageService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should accumulate rate updates into buckets', () => {
    const update1: RateUpdate = {
      pair: CurrencyPair.ETH_USDC,
      price: 3000,
      timestamp: Date.now(),
    };
    const update2: RateUpdate = {
      pair: CurrencyPair.ETH_USDC,
      price: 3100,
      timestamp: Date.now(),
    };

    service.processRate(update1);
    service.processRate(update2);

    const bucket = service.getCurrentBucket(CurrencyPair.ETH_USDC);
    expect(bucket).not.toBeNull();
    expect(bucket!.averagePrice).toBe(3050);
    expect(bucket!.high).toBe(3100);
    expect(bucket!.low).toBe(3000);
    expect(bucket!.tradeCount).toBe(2);
  });

  it('should separate buckets by currency pair', () => {
    service.processRate({
      pair: CurrencyPair.ETH_USDC,
      price: 3000,
      timestamp: Date.now(),
    });
    service.processRate({
      pair: CurrencyPair.ETH_BTC,
      price: 0.05,
      timestamp: Date.now(),
    });

    const usdcBucket = service.getCurrentBucket(CurrencyPair.ETH_USDC);
    const btcBucket = service.getCurrentBucket(CurrencyPair.ETH_BTC);

    expect(usdcBucket!.averagePrice).toBe(3000);
    expect(btcBucket!.averagePrice).toBe(0.05);
  });

  it('should persist hourly average to repository', async () => {
    service.processRate({
      pair: CurrencyPair.ETH_USDC,
      price: 3000,
      timestamp: Date.now(),
    });

    const result = await service.persistHourlyAverage(CurrencyPair.ETH_USDC);

    expect(result).not.toBeNull();
    expect(result!.pair).toBe(CurrencyPair.ETH_USDC);
    expect(mockRepository.upsert).toHaveBeenCalledTimes(1);
  });

  it('should return null when no data for pair', async () => {
    const result = await service.persistHourlyAverage(CurrencyPair.ETH_USDT);
    expect(result).toBeNull();
  });
});
