import { Entity, PrimaryGeneratedColumn, Column, Index } from 'typeorm';

@Entity('hourly_averages')
@Index(['pair', 'hourStart'], { unique: true })
export class HourlyAverageEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  pair: string;

  @Column('real')
  averagePrice: number;

  @Column('real')
  high: number;

  @Column('real')
  low: number;

  @Column('integer')
  tradeCount: number;

  @Column()
  hourStart: string; // ISO string

  @Column({ type: 'datetime', default: () => 'CURRENT_TIMESTAMP' })
  createdAt: Date;
}
