import { Module } from '@nestjs/common';
import { HealthController } from './health.controller';
import { RatesModule } from '../rates/rates.module';

@Module({
  imports: [RatesModule],
  controllers: [HealthController],
})
export class HealthModule {}
