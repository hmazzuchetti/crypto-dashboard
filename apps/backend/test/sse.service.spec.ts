import { SSEService } from '../src/modules/rates/sse.service';
import { SSEEventType } from '@crypto-dashboard/shared-types';
import { EventEmitter } from 'events';

describe('SSEService', () => {
  let service: SSEService;

  beforeEach(() => {
    service = new SSEService();
  });

  function createMockResponse() {
    const emitter = new EventEmitter();
    const chunks: string[] = [];
    return {
      response: {
        write: jest.fn((data: string) => chunks.push(data)),
        on: (event: string, cb: () => void) => emitter.on(event, cb),
        emit: emitter.emit.bind(emitter),
      } as any,
      chunks,
      emitter,
    };
  }

  it('should add and track clients', () => {
    const { response } = createMockResponse();
    service.addClient('client-1', response);
    expect(service.getClientCount()).toBe(1);
  });

  it('should broadcast to all connected clients', () => {
    const mock1 = createMockResponse();
    const mock2 = createMockResponse();

    service.addClient('client-1', mock1.response);
    service.addClient('client-2', mock2.response);

    service.broadcast(SSEEventType.RATE_UPDATE, { price: 3000 });

    expect(mock1.response.write).toHaveBeenCalledTimes(1);
    expect(mock2.response.write).toHaveBeenCalledTimes(1);

    const payload = mock1.chunks[0];
    expect(payload).toContain('event: rate-update');
    expect(payload).toContain('"price":3000');
  });

  it('should remove client on close', () => {
    const { response, emitter } = createMockResponse();
    service.addClient('client-1', response);
    expect(service.getClientCount()).toBe(1);

    emitter.emit('close');
    expect(service.getClientCount()).toBe(0);
  });
});
