import { Controller, Get, Param, Req, Res, Logger } from '@nestjs/common';
import { Request, Response } from 'express';
import { RatesService } from './rates.service';
import { SSEService } from './sse.service';
import { CurrencyPair, SSEEventType } from '@crypto-dashboard/shared-types';
import { randomBytes } from 'crypto';

@Controller('api/rates')
export class RatesController {
  private readonly logger = new Logger(RatesController.name);

  constructor(
    private readonly ratesService: RatesService,
    private readonly sseService: SSEService,
  ) {}

  /**
   * SSE endpoint — clients connect here for real-time updates
   */
  @Get('stream')
  async stream(@Req() req: Request, @Res() res: Response) {
    const clientId = randomBytes(8).toString('hex');

    // Set SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no'); // nginx
    res.flushHeaders();

    // Register SSE client
    this.sseService.addClient(clientId, res);

    // Send initial state
    const initialState = await this.ratesService.getInitialState();
    const event = {
      type: SSEEventType.INITIAL_STATE,
      data: initialState,
      timestamp: Date.now(),
    };
    res.write(`event: ${SSEEventType.INITIAL_STATE}\ndata: ${JSON.stringify(event)}\n\n`);

    // Keep alive with comments every 30s
    const keepAlive = setInterval(() => {
      res.write(': keepalive\n\n');
    }, 30000);

    req.on('close', () => {
      clearInterval(keepAlive);
    });
  }

  /**
   * REST endpoint — get latest rates
   */
  @Get('latest')
  getLatestRates() {
    const rates = this.ratesService.getLatestRates();
    return Object.fromEntries(rates);
  }

  /**
   * REST endpoint — get price history for a pair
   */
  @Get('history/:pair')
  getPriceHistory(@Param('pair') pair: string) {
    const currencyPair = pair as CurrencyPair;
    if (!Object.values(CurrencyPair).includes(currencyPair)) {
      return { error: `Invalid currency pair: ${pair}` };
    }
    return this.ratesService.getPriceHistory(currencyPair);
  }
}
