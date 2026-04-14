import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PriceText } from './PriceText';
import { CurrencyPair } from '@crypto-dashboard/shared-types';

describe('PriceText', () => {
  it('renders "--" when price is null', () => {
    render(<PriceText price={null} pair={CurrencyPair.ETH_USDC} />);
    expect(screen.getByText('--')).toBeInTheDocument();
  });

  it('renders USD price with $ prefix and 2 decimals', () => {
    const { container } = render(
      <PriceText price={2345.678} pair={CurrencyPair.ETH_USDC} />,
    );
    expect(container.textContent).toContain('$');
    expect(container.textContent).toContain('2,345.68');
  });

  it('renders USDT price with $ prefix', () => {
    const { container } = render(
      <PriceText price={2345.12} pair={CurrencyPair.ETH_USDT} />,
    );
    expect(container.textContent).toContain('$');
    expect(container.textContent).toContain('2,345.12');
  });

  it('renders BTC price with 6 decimals and BTC suffix', () => {
    const { container } = render(
      <PriceText price={0.031532} pair={CurrencyPair.ETH_BTC} />,
    );
    expect(container.textContent).toContain('0.031532');
    expect(container.textContent).toContain('BTC');
    expect(container.textContent).not.toContain('$');
  });

  it('applies correct font size for each size prop', () => {
    const { rerender, container } = render(
      <PriceText price={100} pair={CurrencyPair.ETH_USDC} size="sm" />,
    );
    expect(container.firstElementChild).toHaveStyle({ fontSize: '14px' });

    rerender(<PriceText price={100} pair={CurrencyPair.ETH_USDC} size="lg" />);
    expect(container.firstElementChild).toHaveStyle({ fontSize: '32px' });
  });

  it('defaults to md size', () => {
    const { container } = render(
      <PriceText price={100} pair={CurrencyPair.ETH_USDC} />,
    );
    expect(container.firstElementChild).toHaveStyle({ fontSize: '24px' });
  });
});
