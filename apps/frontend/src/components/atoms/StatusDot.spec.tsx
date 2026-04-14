import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { StatusDot } from './StatusDot';

describe('StatusDot', () => {
  it('renders "Connected" label for connected status', () => {
    render(<StatusDot status="connected" />);
    expect(screen.getByText('Connected')).toBeInTheDocument();
  });

  it('renders "Connecting..." label for connecting status', () => {
    render(<StatusDot status="connecting" />);
    expect(screen.getByText('Connecting...')).toBeInTheDocument();
  });

  it('renders "Disconnected" label for disconnected status', () => {
    render(<StatusDot status="disconnected" />);
    expect(screen.getByText('Disconnected')).toBeInTheDocument();
  });

  it('renders "Reconnecting..." label for reconnecting status', () => {
    render(<StatusDot status="reconnecting" />);
    expect(screen.getByText('Reconnecting...')).toBeInTheDocument();
  });

  it('applies pulse animation for connecting state', () => {
    const { container } = render(<StatusDot status="connecting" />);
    // The dot is the first child span inside the wrapper span
    const dot = container.querySelector('span > span');
    expect(dot).toHaveStyle({ animation: 'pulse 1.5s infinite' });
  });

  it('does not apply pulse animation for connected state', () => {
    const { container } = render(<StatusDot status="connected" />);
    const dot = container.querySelector('span > span');
    expect(dot).toHaveStyle({ animation: 'none' });
  });
});
