
import { io, type Socket } from 'socket.io-client';
import { CLIENT_EVENTS } from '@cockpit/protocol';

export type SocketStatus =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'reconnecting';

type Handler = (payload: unknown) => void;

const SERVER_KICK_RETRY_MS = 1000;
const REJECTED_RETRY_MS = 2000;

export class SocketClient {
  status: SocketStatus = 'disconnected';

  private socket: Socket | null = null;
  private handlers = new Map<string, Set<Handler>>();
  private statusListeners = new Set<
    (status: SocketStatus) => void
  >();

  connect(url: string, orgId: string): void {
    if (this.socket) {
      this.disconnect();
    }

    this.setStatus('connecting');

    const socket = io(url, {
      auth: { 'org-id': orgId },
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });

    this.socket = socket;

    socket.on('connect', () => {
      if (this.socket !== socket) return;

      this.setStatus('connected');

      for (const topic of this.handlers.keys()) {
        socket.emit(CLIENT_EVENTS.SUBSCRIBE, { topic });
      }
    });

    socket.on('connect_error', () => {
      if (this.socket !== socket) return;

      this.setStatus('reconnecting');

      if (!socket.active) {
        setTimeout(() => {
          if (
            this.socket === socket &&
            !socket.connected
          ) {
            socket.connect();
          }
        }, REJECTED_RETRY_MS);
      }
    });

    socket.on('disconnect', (reason: string) => {
      if (this.socket !== socket) return;

      if (reason === 'io client disconnect') {
        this.setStatus('disconnected');
        return;
      }

      this.setStatus('reconnecting');

      if (reason === 'io server disconnect') {
        setTimeout(() => {
          if (this.socket === socket) {
            socket.connect();
          }
        }, SERVER_KICK_RETRY_MS);
      }
    });

    socket.io.on('reconnect_failed', () => {
      if (this.socket === socket) {
        this.setStatus('disconnected');
      }
    });

    socket.onAny((event: string, payload: unknown) => {
      if (this.socket !== socket) return;

      const handlers = this.handlers.get(event);
      if (!handlers) return;

      for (const handler of handlers) {
        handler(payload);
      }
    });
  }

  disconnect(): void {
    if (this.socket) {
      const socket = this.socket;
      this.socket = null;

      socket.removeAllListeners();
      socket.io.removeAllListeners('reconnect_failed');
      socket.disconnect();
    }

    this.setStatus('disconnected');
  }

  onStatus(
    callback: (status: SocketStatus) => void
  ): () => void {
    this.statusListeners.add(callback);

    return () => {
      this.statusListeners.delete(callback);
    };
  }

  subscribe(
    topic: string,
    handler: Handler
  ): () => void {
    let handlers = this.handlers.get(topic);

    if (!handlers) {
      handlers = new Set();
      this.handlers.set(topic, handlers);

      if (this.socket?.connected) {
        this.socket.emit(CLIENT_EVENTS.SUBSCRIBE, {
          topic,
        });
      }
    }

    handlers.add(handler);

    return () => {
      const current = this.handlers.get(topic);
      if (!current) return;

      current.delete(handler);

      if (current.size === 0) {
        this.handlers.delete(topic);

        if (this.socket?.connected) {
          this.socket.emit(
            CLIENT_EVENTS.UNSUBSCRIBE,
            { topic }
          );
        }
      }
    };
  }

  private setStatus(status: SocketStatus): void {
    if (this.status === status) return;

    this.status = status;

    for (const listener of this.statusListeners) {
      listener(status);
    }
  }
}

export const socketClient = new SocketClient();

// Test-only hook. Never expose in production.
if (
  import.meta.env.DEV &&
  import.meta.env.VITE_ENABLE_TEST_HOOKS === 'true'
) {
  Object.assign(window, {
    __testSocketClient: socketClient,
  });
}
