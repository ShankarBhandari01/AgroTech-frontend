import { io, Socket } from "socket.io-client";

class SocketService {
  private socket: Socket | null = null;
  private listeners: Map<string, Set<(data: any) => void>> = new Map();

  constructor() {}

  public connect(namespace: string = "/prediction") {
    if (!this.socket) {
     const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL!;

     this.socket = io(`${SOCKET_URL}${namespace}`, {
       transports: ["websocket", "polling"],
     });

      this.socket.on("connect", () => {
        console.log(`WebSocket connected globally to ${namespace}`);
      });

      this.socket.on("disconnect", () => {
        console.log(`WebSocket disconnected globally from ${namespace}`);
      });

      // Forward events to registered listeners
      this.socket.onAny((event, ...args) => {
        if (this.listeners.has(event)) {
          this.listeners.get(event)!.forEach((callback) => callback(args[0]));
        }
      });
    }
    return this.socket;
  }

  public disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  public emit(event: string, data: any) {
    if (this.socket) {
      this.socket.emit(event, data);
    } else {
      console.warn("Socket not connected. Cannot emit event:", event);
    }
  }

  public on(event: string, callback: (data: any) => void) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);
  }

  public off(event: string, callback: (data: any) => void) {
    if (this.listeners.has(event)) {
      this.listeners.get(event)!.delete(callback);
    }
  }
}

export const socketService = new SocketService();
