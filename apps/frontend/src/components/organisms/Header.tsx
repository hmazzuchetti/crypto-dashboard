import React from 'react';
import { StatusDot } from '../atoms/StatusDot';
import { useDashboardStore } from '../../stores/dashboard-store';

export const Header: React.FC = () => {
  const finnhubStatus = useDashboardStore((s) => s.finnhubStatus);
  const clientStatus = useDashboardStore((s) => s.clientStatus);

  return (
    <header
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '16px 24px',
        borderBottom: '1px solid var(--border)',
        backgroundColor: 'var(--bg-secondary)',
      }}
    >
      <div>
        <h1 style={{ fontSize: '20px', fontWeight: 700 }}>Crypto Dashboard</h1>
        <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
          Real-time ETH exchange rates
        </p>
      </div>
      <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '2px' }}>
            Finnhub
          </div>
          <StatusDot status={finnhubStatus} />
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '2px' }}>
            Stream
          </div>
          <StatusDot status={clientStatus} />
        </div>
      </div>
    </header>
  );
};
