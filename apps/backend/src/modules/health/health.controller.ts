import { Controller, Get } from '@nestjs/common';
import { FinnhubService } from '../rates/finnhub.service';
import { HealthCheckResponse } from '@crypto-dashboard/shared-types';

const startTime = Date.now();

@Controller('api/health')
export class HealthController {
  constructor(private readonly finnhubService: FinnhubService) {}

  @Get()
  getHealth(): HealthCheckResponse {
    const finnhubStatus = this.finnhubService.getConnectionStatus();
    return {
      status: finnhubStatus === 'connected' ? 'ok' : 'degraded',
      finnhub: finnhubStatus,
      uptime: Math.floor((Date.now() - startTime) / 1000),
      timestamp: new Date().toISOString(),
    };
  }
}
