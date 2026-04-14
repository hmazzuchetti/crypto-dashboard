import React from 'react';
import { CurrencyPair } from '@crypto-dashboard/shared-types';

interface PriceTextProps {
  price: number | null;
  pair: CurrencyPair;
  size?: 'sm' | 'md' | 'lg';
}

function formatPrice(price: number, pair: CurrencyPair): string {
  if (pair === CurrencyPair.ETH_BTC) {
    return price.toFixed(6);
  }
  return price.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function getPrefix(pair: CurrencyPair): string {
  if (pair === CurrencyPair.ETH_BTC) return '';
  return '$';
}

function getSuffix(pair: CurrencyPair): string {
  if (pair === CurrencyPair.ETH_BTC) return ' BTC';
  return '';
}

const SIZES = {
  sm: '14px',
  md: '24px',
  lg: '32px',
};

export const PriceText: React.FC<PriceTextProps> = ({ price, pair, size = 'md' }) => {
  if (price === null) {
    return (
      <span style={{ fontSize: SIZES[size], color: 'var(--text-muted)' }}>
        --
      </span>
    );
  }

  return (
    <span
      style={{
        fontSize: SIZES[size],
        fontWeight: 600,
        color: 'var(--text-primary)',
        fontFamily: "'SF Mono', 'Fira Code', monospace",
      }}
    >
      {getPrefix(pair)}
      {formatPrice(price, pair)}
      {getSuffix(pair)}
    </span>
  );
};
