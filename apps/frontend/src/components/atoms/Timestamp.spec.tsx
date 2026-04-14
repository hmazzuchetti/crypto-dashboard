import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Timestamp } from './Timestamp';

describe('Timestamp', () => {
  it('renders "No data yet" when timestamp is null', () => {
    render(<Timestamp timestamp={null} />);
    expect(screen.getByText('No data yet')).toBeInTheDocument();
  });

  it('renders formatted time when timestamp is provided', () => {
    // 2024-01-15T14:30:00Z
    const ts = new Date('2024-01-15T14:30:00Z').getTime();
    const { container } = render(<Timestamp timestamp={ts} />);
    // Should contain a time string (format depends on locale, just check it's not "No data yet")
    expect(container.textContent).not.toBe('No data yet');
    expect(container.textContent).toBeTruthy();
  });
});
