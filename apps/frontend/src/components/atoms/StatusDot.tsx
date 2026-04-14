import React from 'react';

interface StatusDotProps {
  status: 'connected' | 'connecting' | 'disconnected' | 'reconnecting';
}

const STATUS_COLORS: Record<string, string> = {
  connected: 'var(--green)',
  connecting: 'var(--yellow)',
  disconnected: 'var(--red)',
  reconnecting: 'var(--yellow)',
};

const STATUS_LABELS: Record<string, string> = {
  connected: 'Connected',
  connecting: 'Connecting...',
  disconnected: 'Disconnected',
  reconnecting: 'Reconnecting...',
};

export const StatusDot: React.FC<StatusDotProps> = ({ status }) => {
  const color = STATUS_COLORS[status] || STATUS_COLORS.disconnected;
  const label = STATUS_LABELS[status] || status;

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        fontSize: '13px',
        color: 'var(--text-secondary)',
      }}
    >
      <span
        style={{
          width: '8px',
          height: '8px',
          borderRadius: '50%',
          backgroundColor: color,
          display: 'inline-block',
          animation: status === 'connecting' || status === 'reconnecting'
            ? 'pulse 1.5s infinite'
            : 'none',
        }}
      />
      {label}
    </span>
  );
};
