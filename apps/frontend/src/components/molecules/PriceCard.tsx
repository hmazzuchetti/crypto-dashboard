import React from 'react';
import { CurrencyPair, RateUpdate, HourlyAverage } from '@crypto-dashboard/shared-types';
import { PriceText } from '../atoms/PriceText';
import { Timestamp } from '../atoms/Timestamp';

interface PriceCardProps {
  pair: CurrencyPair;
  rate: RateUpdate | null;
  hourlyAverage: HourlyAverage | null;
}

const PAIR_LABELS: Record<CurrencyPair, string> = {
  [CurrencyPair.ETH_USDC]: 'ETH / USDC',
  [CurrencyPair.ETH_USDT]: 'ETH / USDT',
  [CurrencyPair.ETH_BTC]: 'ETH / BTC',
};

const PAIR_ICONS: Record<CurrencyPair, string> = {
  [CurrencyPair.ETH_USDC]: 'USDC',
  [CurrencyPair.ETH_USDT]: 'USDT',
  [CurrencyPair.ETH_BTC]: 'BTC',
};

export const PriceCard: React.FC<PriceCardProps> = ({ pair, rate, hourlyAverage }) => {
  return (
    <div
      style={{
        backgroundColor: 'var(--bg-card)',
        border: '1px solid var(--border)',
        borderRadius: '12px',
        padding: '20px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '2px' }}>
            {PAIR_ICONS[pair]}
          </div>
          <div style={{ fontSize: '16px', fontWeight: 600 }}>{PAIR_LABELS[pair]}</div>
        </div>
      </div>

      {/* Current Price */}
      <div>
        <PriceText price={rate?.price ?? null} pair={pair} size="lg" />
      </div>

      {/* Last Update */}
      <Timestamp timestamp={rate?.timestamp ?? null} />

      {/* Hourly Average */}
      {hourlyAverage && (
        <div
          style={{
            borderTop: '1px solid var(--border)',
            paddingTop: '12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '4px',
          }}
        >
          <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
            Hourly Average
          </span>
          <PriceText price={hourlyAverage.averagePrice} pair={pair} size="sm" />
          <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
            H: <PriceText price={hourlyAverage.high} pair={pair} size="sm" /> / L:{' '}
            <PriceText price={hourlyAverage.low} pair={pair} size="sm" /> ({hourlyAverage.tradeCount} trades)
          </span>
        </div>
      )}
    </div>
  );
};
