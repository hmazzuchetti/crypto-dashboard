import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RatesController } from './rates.controller';
import { RatesService } from './rates.service';
import { FinnhubService } from './finnhub.service';
import { SSEService } from './sse.service';
import { HourlyAverageService } from './hourly-average.service';
import { HourlyAverageEntity } from './entities/hourly-average.entity';

@Module({
  imports: [TypeOrmModule.forFeature([HourlyAverageEntity])],
  controllers: [RatesController],
  providers: [RatesService, FinnhubService, SSEService, HourlyAverageService],
  exports: [RatesService, FinnhubService],
})
export class RatesModule {}
