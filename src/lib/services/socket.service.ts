import { io, Socket } from "socket.io-client";
class SocketService {
  private socket: Socket | null = null;
  private listeners: Map<string, Set<(data: any) => void>> = new Map();

  constructor() {}

  public  connect(token?: string, namespace: string = "/") {
    if (!this.socket) {
     const SOCKET_URL =
       process.env.NEXT_PUBLIC_SOCKET_URL_DEMO || "http://localhost:8080";

     // Ensure namespace starts with / or is just empty string
     const nsp = namespace.startsWith("/") ? namespace : `/${namespace}`;
     // If namespace is just "/", append nothing to URL because socket.io io() defaults to root
     const url = nsp === "/" ? SOCKET_URL : `${SOCKET_URL}${nsp}`;
    
     this.socket = io(url, {
       auth: token ? { token } : undefined,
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
