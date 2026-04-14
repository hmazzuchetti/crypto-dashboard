import { Injectable, Logger } from '@nestjs/common';
import { Response } from 'express';
import { SSEEvent, SSEEventType } from '@crypto-dashboard/shared-types';

interface SSEClient {
  id: string;
  response: Response;
}

@Injectable()
export class SSEService {
  private readonly logger = new Logger(SSEService.name);
  private clients: Map<string, SSEClient> = new Map();

  addClient(id: string, response: Response): void {
    this.clients.set(id, { id, response });
    this.logger.log(`SSE client connected: ${id} (total: ${this.clients.size})`);

    response.on('close', () => {
      this.clients.delete(id);
      this.logger.log(`SSE client disconnected: ${id} (total: ${this.clients.size})`);
    });
  }

  broadcast<T>(type: SSEEventType, data: T): void {
    const event: SSEEvent<T> = {
      type,
      data,
      timestamp: Date.now(),
    };

    const payload = `event: ${type}\ndata: ${JSON.stringify(event)}\n\n`;

    for (const [id, client] of this.clients) {
      try {
        client.response.write(payload);
      } catch (err) {
        this.logger.error(`Failed to send to client ${id}`, err);
        this.clients.delete(id);
      }
    }
  }

  getClientCount(): number {
    return this.clients.size;
  }
}
