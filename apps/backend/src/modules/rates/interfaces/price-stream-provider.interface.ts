import { Observable } from 'rxjs';
import { RateUpdate, ConnectionStatus } from '@crypto-dashboard/shared-types';

export interface IPriceStreamProvider {
  connect(): void;
  disconnect(): void;
  getRateStream(): Observable<RateUpdate>;
  getConnectionStatus(): ConnectionStatus;
  onStatusChange(callback: (status: ConnectionStatus) => void): void;
}

export const PRICE_STREAM_PROVIDER = Symbol('PRICE_STREAM_PROVIDER');
