import {
  SSEEventType,
  SSEEvent,
  RateUpdate,
  HourlyAverage,
  ConnectionStatus,
  InitialState,
} from '@crypto-dashboard/shared-types';

export type SSEEventHandler = {
  onRateUpdate?: (data: RateUpdate) => void;
  onHourlyAverage?: (data: HourlyAverage) => void;
  onConnectionStatus?: (status: ConnectionStatus) => void;
  onInitialState?: (state: InitialState) => void;
  onClientStatus?: (status: 'connecting' | 'connected' | 'disconnected') => void;
};

export class SSEClient {
  private eventSource: EventSource | null = null;
  private handlers: SSEEventHandler;
  private reconnectTimeout: number | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 15;

  constructor(
    private readonly url: string,
    handlers: SSEEventHandler,
  ) {
    this.handlers = handlers;
  }

  connect(): void {
    this.handlers.onClientStatus?.('connecting');

    try {
      this.eventSource = new EventSource(this.url);

      this.eventSource.onopen = () => {
        this.reconnectAttempts = 0;
        this.handlers.onClientStatus?.('connected');
      };

      this.eventSource.onerror = () => {
        this.handlers.onClientStatus?.('disconnected');
        this.eventSource?.close();
        this.scheduleReconnect();
      };

      // Listen to typed events
      this.eventSource.addEventListener(SSEEventType.INITIAL_STATE, (e) => {
        const event: SSEEvent<InitialState> = JSON.parse((e as MessageEvent).data);
        this.handlers.onInitialState?.(event.data);
      });

      this.eventSource.addEventListener(SSEEventType.RATE_UPDATE, (e) => {
        const event: SSEEvent<RateUpdate> = JSON.parse((e as MessageEvent).data);
        this.handlers.onRateUpdate?.(event.data);
      });

      this.eventSource.addEventListener(SSEEventType.HOURLY_AVERAGE, (e) => {
        const event: SSEEvent<HourlyAverage> = JSON.parse((e as MessageEvent).data);
        this.handlers.onHourlyAverage?.(event.data);
      });

      this.eventSource.addEventListener(SSEEventType.CONNECTION_STATUS, (e) => {
        const event: SSEEvent<{ status: ConnectionStatus }> = JSON.parse(
          (e as MessageEvent).data,
        );
        this.handlers.onConnectionStatus?.(event.data.status);
      });
    } catch (err) {
      console.error('Failed to create EventSource:', err);
      this.handlers.onClientStatus?.('disconnected');
      this.scheduleReconnect();
    }
  }

  disconnect(): void {
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }
    this.eventSource?.close();
    this.eventSource = null;
    this.handlers.onClientStatus?.('disconnected');
  }

  private scheduleReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Max SSE reconnection attempts reached');
      return;
    }

    this.reconnectAttempts++;
    const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30000) + Math.random() * 1000;

    this.reconnectTimeout = window.setTimeout(() => {
      console.log(`SSE reconnecting (attempt ${this.reconnectAttempts})...`);
      this.connect();
    }, delay);
  }
}
