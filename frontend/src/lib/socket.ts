import { io, Socket } from 'socket.io-client';
import { api } from './api';

type SocketEventMap = {
  connect: undefined;
  disconnect: string;
  error: { message: string };
  message: any;
  typing: { userId: string; isTyping: boolean };
  read: { userId: string };
  user_joined: { userId: string };
  user_left: { userId: string };
  reveal_status: { requested: boolean; myConsent: boolean; otherConsent: boolean; bothConsented: boolean };
  reveal_request: { userId: string };
  reveal_response: { userId: string; consent: boolean };
};

type EventHandler<T> = (data: T) => void;

class SocketManager {
  private socket: Socket | null = null;
  private matchId: string | null = null;
  private eventHandlers: Map<string, Set<EventHandler<any>>> = new Map();
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;

  connect(token: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.socket?.connected) {
        resolve();
        return;
      }

      this.socket = io(api.getWsUrl(), {
        auth: { token },
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: this.maxReconnectAttempts,
        reconnectionDelay: 1000,
      });

      this.socket.on('connect', () => {
        console.log('Socket connected:', this.socket?.id);
        this.reconnectAttempts = 0;
        this.emit('connect', undefined as unknown as undefined);
        if (this.matchId) {
          this.joinMatch(this.matchId);
        }
        resolve();
      });

      this.socket.on('disconnect', (reason: string) => {
        console.log('Socket disconnected:', reason);
        this.emit('disconnect', reason);
      });

      this.socket.on('connect_error', (error) => {
        console.error('Socket connection error:', error);
        this.reconnectAttempts++;
        if (this.reconnectAttempts >= this.maxReconnectAttempts) {
          reject(new Error('Max reconnection attempts reached'));
        }
      });

      // Register default event handlers
      this.registerDefaultHandlers();
    });
  }

  private registerDefaultHandlers() {
    if (!this.socket) return;

    const events: (keyof SocketEventMap)[] = [
      'error', 'message', 'typing', 'read',
      'user_joined', 'user_left',
      'reveal_status', 'reveal_request', 'reveal_response'
    ];

    events.forEach(event => {
      this.socket?.on(event, (data: any) => {
        this.emit(event, data);
      });
    });
  }

  private emit<K extends keyof SocketEventMap>(event: K, data: SocketEventMap[K]) {
    const handlers = this.eventHandlers.get(event);
    if (handlers) {
      handlers.forEach(handler => handler(data));
    }
  }

  on<K extends keyof SocketEventMap>(event: K, handler: EventHandler<SocketEventMap[K]>) {
    if (!this.eventHandlers.has(event)) {
      this.eventHandlers.set(event, new Set());
    }
    this.eventHandlers.get(event)!.add(handler);
  }

  off<K extends keyof SocketEventMap>(event: K, handler: EventHandler<SocketEventMap[K]>) {
    this.eventHandlers.get(event)?.delete(handler);
  }

  joinMatch(matchId: string) {
    this.matchId = matchId;
    if (this.socket?.connected) {
      this.socket.emit('join_match', matchId);
    }
  }

  leaveMatch(matchId: string) {
    if (this.socket?.connected) {
      this.socket.emit('leave_match', matchId);
    }
    if (this.matchId === matchId) {
      this.matchId = null;
    }
  }

  sendMessage(matchId: string, content: string) {
    this.socket?.emit('message', { matchId, content });
  }

  sendTyping(matchId: string, isTyping: boolean) {
    this.socket?.emit('typing', { matchId, isTyping });
  }

  markAsRead(matchId: string) {
    this.socket?.emit('read', { matchId });
  }

  requestReveal(matchId: string) {
    this.socket?.emit('reveal_request', { matchId });
  }

  respondToReveal(matchId: string, consent: boolean) {
    this.socket?.emit('reveal_response', { matchId, consent });
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.matchId = null;
      this.eventHandlers.clear();
      this.reconnectAttempts = 0;
    }
  }

  isConnected(): boolean {
    return this.socket?.connected ?? false;
  }
}

export const socketManager = new SocketManager();
export default socketManager;