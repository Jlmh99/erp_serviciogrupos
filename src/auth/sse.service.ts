import { Injectable } from '@nestjs/common';

interface SseClient {
  id: string;
  userId: string;
  res: any;
}

@Injectable()
export class SseService {
  private clients: Map<string, SseClient> = new Map();

  addClient(clientId: string, userId: string, res: any): void {
    console.log('[SSE-Groups Service] Client added:', clientId);
    this.clients.set(clientId, { id: clientId, userId, res });
  }

  removeClient(clientId: string): void {
    console.log('[SSE-Groups Service] Client removed:', clientId);
    this.clients.delete(clientId);
  }

  sendEvent(res: any, event: string, data: any): void {
    if (res && !res.writableEnded) {
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    }
  }

  sendPing(res: any): void {
    if (res && !res.writableEnded) {
      res.write(`: heartbeat\n\n`);
    }
  }
}