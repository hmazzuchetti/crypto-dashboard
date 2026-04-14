import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RatesModule } from './modules/rates/rates.module';
import { HealthModule } from './modules/health/health.module';
import { HourlyAverageEntity } from './modules/rates/entities/hourly-average.entity';
import { join } from 'path';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: join(__dirname, '..', '..', '..', '.env'),
    }),
    TypeOrmModule.forRoot({
      type: 'better-sqlite3',
      database: join(__dirname, '..', 'data', 'crypto-dashboard.db'),
      entities: [HourlyAverageEntity],
      synchronize: true, // OK for dev/assessment
    }),
    RatesModule,
    HealthModule,
  ],
})
export class AppModule {}
