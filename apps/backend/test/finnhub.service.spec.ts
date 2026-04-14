import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { FinnhubService } from '../src/modules/rates/finnhub.service';
import { ConnectionStatus } from '@crypto-dashboard/shared-types';

describe('FinnhubService', () => {
  let service: FinnhubService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FinnhubService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockReturnValue(undefined), // No API key in tests
          },
        },
      ],
    }).compile();

    service = module.get<FinnhubService>(FinnhubService);
  });

  afterEach(() => {
    service.disconnect();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should start disconnected when no API key', () => {
    service.connect();
    expect(service.getConnectionStatus()).toBe(ConnectionStatus.DISCONNECTED);
  });

  it('should provide an observable rate stream', () => {
    const stream = service.getRateStream();
    expect(stream).toBeDefined();
    expect(stream.subscribe).toBeDefined();
  });

  it('should notify status changes', () => {
    const callback = jest.fn();
    service.onStatusChange(callback);
    service.connect(); // Will fail gracefully without API key
    expect(callback).toHaveBeenCalledWith(ConnectionStatus.DISCONNECTED);
  });
});
