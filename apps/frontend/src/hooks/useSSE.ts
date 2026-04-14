import { useEffect, useRef } from 'react';
import { SSEClient } from '../services/sse-client';
import { useDashboardStore } from '../stores/dashboard-store';

const SSE_URL = '/api/rates/stream';

export function useSSE(): void {
  const clientRef = useRef<SSEClient | null>(null);

  const setRate = useDashboardStore((s) => s.setRate);
  const setHourlyAverage = useDashboardStore((s) => s.setHourlyAverage);
  const setFinnhubStatus = useDashboardStore((s) => s.setFinnhubStatus);
  const setClientStatus = useDashboardStore((s) => s.setClientStatus);
  const setInitialState = useDashboardStore((s) => s.setInitialState);

  useEffect(() => {
    const client = new SSEClient(SSE_URL, {
      onRateUpdate: setRate,
      onHourlyAverage: setHourlyAverage,
      onConnectionStatus: setFinnhubStatus,
      onClientStatus: setClientStatus,
      onInitialState: (state) => {
        setInitialState(state.rates, state.hourlyAverages);
        setFinnhubStatus(state.connectionStatus);
      },
    });

    client.connect();
    clientRef.current = client;

    return () => {
      client.disconnect();
    };
  }, [setRate, setHourlyAverage, setFinnhubStatus, setClientStatus, setInitialState]);
}
