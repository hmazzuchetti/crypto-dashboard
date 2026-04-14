import React from 'react';
import { CurrencyPair } from '@crypto-dashboard/shared-types';
import { useSSE } from './hooks/useSSE';
import { useDashboardStore } from './stores/dashboard-store';
import { ErrorBoundary } from './components/ErrorBoundary';
import { DashboardLayout } from './components/templates/DashboardLayout';
import { Header } from './components/organisms/Header';
import { PriceCard } from './components/molecules/PriceCard';
import { CurrencyChart } from './components/organisms/CurrencyChart';

const PAIRS = [CurrencyPair.ETH_USDC, CurrencyPair.ETH_USDT, CurrencyPair.ETH_BTC];

export const App: React.FC = () => {
  useSSE();

  const rates = useDashboardStore((s) => s.rates);
  const priceHistory = useDashboardStore((s) => s.priceHistory);
  const hourlyAverages = useDashboardStore((s) => s.hourlyAverages);
  const clientStatus = useDashboardStore((s) => s.clientStatus);

  return (
    <ErrorBoundary>
      <DashboardLayout>
      <Header />

      <main style={{ padding: '24px', flex: 1 }}>
        {/* Error banner when disconnected */}
        {clientStatus === 'disconnected' && (
          <div
            style={{
              backgroundColor: 'rgba(248, 81, 73, 0.1)',
              border: '1px solid var(--red)',
              borderRadius: '8px',
              padding: '12px 16px',
              marginBottom: '24px',
              fontSize: '14px',
              color: 'var(--red)',
            }}
          >
            Unable to connect to the server. Attempting to reconnect...
          </div>
        )}

        {/* Price cards */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '16px',
            marginBottom: '24px',
          }}
        >
          {PAIRS.map((pair) => (
            <PriceCard
              key={pair}
              pair={pair}
              rate={rates[pair]}
              hourlyAverage={
                hourlyAverages[pair]?.length > 0
                  ? hourlyAverages[pair][hourlyAverages[pair].length - 1]
                  : null
              }
            />
          ))}
        </div>

        {/* Charts */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))',
            gap: '16px',
          }}
        >
          {PAIRS.map((pair) => (
            <CurrencyChart key={pair} pair={pair} data={priceHistory[pair]} />
          ))}
        </div>
      </main>
      </DashboardLayout>
    </ErrorBoundary>
  );
};
