import React, { useEffect, useRef } from 'react';
import { createChart, IChartApi, ISeriesApi, LineData, Time } from 'lightweight-charts';
import { CurrencyPair, PricePoint } from '@crypto-dashboard/shared-types';

interface CurrencyChartProps {
  pair: CurrencyPair;
  data: PricePoint[];
}

const PAIR_COLORS: Record<CurrencyPair, string> = {
  [CurrencyPair.ETH_USDC]: '#58a6ff',
  [CurrencyPair.ETH_USDT]: '#3fb950',
  [CurrencyPair.ETH_BTC]: '#bc8cff',
};

export const CurrencyChart: React.FC<CurrencyChartProps> = ({ pair, data }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<'Line'> | null>(null);

  // Create chart on mount
  useEffect(() => {
    if (!containerRef.current) return;

    const chart = createChart(containerRef.current, {
      layout: {
        background: { color: 'transparent' },
        textColor: '#8b949e',
        fontSize: 11,
      },
      grid: {
        vertLines: { color: 'rgba(48, 54, 61, 0.3)' },
        horzLines: { color: 'rgba(48, 54, 61, 0.3)' },
      },
      width: containerRef.current.clientWidth,
      height: 250,
      timeScale: {
        timeVisible: true,
        secondsVisible: true,
        borderColor: '#30363d',
      },
      rightPriceScale: {
        borderColor: '#30363d',
      },
      crosshair: {
        mode: 0, // Normal
      },
    });

    const series = chart.addLineSeries({
      color: PAIR_COLORS[pair],
      lineWidth: 2,
      priceFormat: {
        type: 'price',
        precision: pair === CurrencyPair.ETH_BTC ? 6 : 2,
        minMove: pair === CurrencyPair.ETH_BTC ? 0.000001 : 0.01,
      },
    });

    chartRef.current = chart;
    seriesRef.current = series;

    // Resize observer
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        chart.applyOptions({ width: entry.contentRect.width });
      }
    });
    resizeObserver.observe(containerRef.current);

    return () => {
      resizeObserver.disconnect();
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
    };
  }, [pair]);

  // Update data
  useEffect(() => {
    if (!seriesRef.current || data.length === 0) return;

    // Deduplicate and sort by time
    const uniqueData = new Map<number, PricePoint>();
    for (const point of data) {
      uniqueData.set(point.time, point);
    }
    const sortedData = Array.from(uniqueData.values()).sort(
      (a, b) => a.time - b.time,
    );

    seriesRef.current.setData(
      sortedData.map((p) => ({ time: p.time as Time, value: p.value })) as LineData<Time>[],
    );
  }, [data]);

  return (
    <div
      style={{
        backgroundColor: 'var(--bg-card)',
        border: '1px solid var(--border)',
        borderRadius: '12px',
        padding: '16px',
      }}
    >
      <div
        style={{
          fontSize: '14px',
          fontWeight: 600,
          marginBottom: '12px',
          color: PAIR_COLORS[pair],
        }}
      >
        {pair} — Live Chart
      </div>
      <div ref={containerRef} />
    </div>
  );
};
