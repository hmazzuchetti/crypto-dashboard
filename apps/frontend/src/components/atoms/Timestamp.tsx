import React from 'react';

interface TimestampProps {
  timestamp: number | null; // unix ms
}

export const Timestamp: React.FC<TimestampProps> = ({ timestamp }) => {
  if (!timestamp) {
    return (
      <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
        No data yet
      </span>
    );
  }

  const date = new Date(timestamp);
  const timeStr = date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  return (
    <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
      Last update: {timeStr}
    </span>
  );
};
