/**
 * The backend is a plain WebFlux WebSocketHandler (no Socket.IO server — see
 * AppNotificationWebSocketHandler.kt), so this talks to it with the browser's native WebSocket
 * API instead of socket.io-client, which requires a real Socket.IO/Engine.IO server on the other
 * end and was silently failing its handshake (GET /socket.io/... 404) against this backend.
 *
 * The backend pushes one JSON shape per message: { status, jobId, tenantId, taskType, result,
 * error }, tenant-filtered server-side from the connecting JWT — there are no rooms/named events
 * like the old Socket.IO gateway had. This dispatches each message to listeners registered under
 * "predictionStatus" (every message), "predictionCompleted" (status === COMPLETED, kept for
 * backward-compat with existing call sites), and the literal status string itself (e.g. a
 * "HIGH_RISK_FARMER_DETECTED" listener fires when a payload carries that status).
 *
 * Native WebSocket can't set an Authorization header on the upgrade request, so the token travels
 * in the one header the browser WS API *does* let you set: `Sec-WebSocket-Protocol`. We connect
 * with two subprotocol values — a literal marker "access_token" and the JWT itself — which the
 * backend's CookieOrHeaderBearerTokenResolver reads off that header. This keeps the token out of
 * the URL (query params leak into access logs / browser history / referrers).
 */
type Listener = (data: any) => void;

const WS_TOKEN_MARKER = "access_token";

const RECONNECT_BASE_DELAY_MS = 1000;
const RECONNECT_MAX_DELAY_MS = 30000;
// A connection that dies before this elapses (e.g. the server rejects the handshake and closes
// immediately) counts as a FAILED attempt, not a stable session — otherwise onopen (which fires
// on any successful TCP-level upgrade, even one the server closes a moment later for auth
// reasons) resets the backoff to zero every cycle, and a server that keeps rejecting every
// attempt gets hammered at a constant ~1s cadence forever instead of backing off.
const MIN_STABLE_CONNECTION_MS = 2000;
// Give up after this many consecutive failed reconnects so a down backend isn't hammered forever
// (the "hitting after and after" problem). A stable connection resets the counter; an explicit
// connect() call (e.g. user re-login / manual retry) also resets and resumes.
const MAX_RECONNECT_ATTEMPTS = 6;

class SocketService {
  private socket: WebSocket | null = null;
  private listeners: Map<string, Set<Listener>> = new Map();
  private reconnectAttempts = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private currentUrl: string | null = null;
  private currentToken: string | null = null;
  private manuallyClosed = false;
  private connectedAt = 0;

  /**
   * The token is fetched here, from /api/auth/ws-token, rather than passed in by callers — a
   * WebSocket upgrade is the one request the browser can't authenticate with a cookie-backed
   * Authorization header, so it needs the raw JWT. It is held in memory for the lifetime of the
   * connection and never persisted.
   */
  private async fetchToken(): Promise<string | null> {
    try {
      const res = await fetch("/api/auth/ws-token", { cache: "no-store" });
      if (!res.ok) return null;
      const data = await res.json().catch(() => null);
      return typeof data?.token === "string" ? data.token : null;
    } catch {
      return null;
    }
  }

  // "/ws/notifications", not "/notifications". The backend's WebSocket handler mapping has
  // order -1, so on the bare name it also swallowed GET /api/v1/notifications — the REST inbox
  // list — and answered it with a handshake 400 instead of JSON. The socket moved rather than
  // the resource, because a greedy mapping should not own a bare resource name.
  public async connect(namespace: string = "/ws/notifications") {
    if (this.socket && (this.socket.readyState === WebSocket.OPEN || this.socket.readyState === WebSocket.CONNECTING)) {
      return this.socket;
    }

    const token = await this.fetchToken();
    if (!token) {
      return null;
    }
    // A second caller may have opened the socket while we awaited the ticket.
    if (this.socket && (this.socket.readyState === WebSocket.OPEN || this.socket.readyState === WebSocket.CONNECTING)) {
      return this.socket;
    }
    this.reconnectAttempts = 0;

    const rawUrl =
      process.env.NEXT_PUBLIC_SOCKET_URL_DEMO || "http://127.0.0.1:8080/api/v1";
    const SOCKET_URL = rawUrl.replace("//localhost", "//127.0.0.1");
    const nsp = namespace.startsWith("/") ? namespace : `/${namespace}`;
    const wsBase = SOCKET_URL.replace(/^http/, "ws");
    
    // Token goes strictly in the Sec-WebSocket-Protocol header (via subprotocol array ["access_token", token]), NOT in the URL.
    const url = `${wsBase}${nsp}`;

    this.currentUrl = url;
    this.currentToken = token;
    this.manuallyClosed = false;
    this.openSocket(url, nsp);
    return this.socket;
  }

  private openSocket(url: string, nsp: string) {
    const socket = this.currentToken
      ? new WebSocket(url, [WS_TOKEN_MARKER, this.currentToken])
      : new WebSocket(url);

    socket.onopen = () => {
      this.connectedAt = Date.now();
      console.log(`WebSocket connected to ${nsp}`);
    };

    socket.onmessage = (event) => {
      this.dispatch(event.data);
    };

    socket.onclose = () => {
      console.log(`WebSocket disconnected from ${nsp}`);
      const wasStable = this.connectedAt > 0 && Date.now() - this.connectedAt >= MIN_STABLE_CONNECTION_MS;
      if (wasStable) {
        this.reconnectAttempts = 0;
      }
      this.connectedAt = 0;
      if (!this.manuallyClosed) {
        this.scheduleReconnect(nsp);
      }
    };

    socket.onerror = () => {
      console.warn(`WebSocket error on ${nsp}`);
    };

    this.socket = socket;
  }

  private scheduleReconnect(nsp: string) {
    if (this.reconnectTimer || !this.currentUrl) return;
    // Stop after a bounded number of consecutive failures instead of reconnecting forever. Resumes
    // on the next explicit connect() (manual retry / re-login), which resets the counter.
    if (this.reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
      console.warn(`WebSocket giving up after ${MAX_RECONNECT_ATTEMPTS} failed reconnects to ${nsp}`);
      return;
    }
    const delay = Math.min(RECONNECT_BASE_DELAY_MS * 2 ** this.reconnectAttempts, RECONNECT_MAX_DELAY_MS);
    this.reconnectAttempts += 1;
    this.reconnectTimer = setTimeout(async () => {
      this.reconnectTimer = null;
      if (this.manuallyClosed || !this.currentUrl) return;
      // Re-fetch the ticket: the access token this socket first connected with may well have
      // expired during the outage, and reconnecting with it just gets rejected forever.
      const fresh = await this.fetchToken();
      if (this.manuallyClosed || !this.currentUrl) return;
      this.currentToken = fresh ?? this.currentToken;
      this.openSocket(this.currentUrl, nsp);
    }, delay);
  }

  private dispatch(raw: unknown) {
    if (typeof raw !== "string") return;
    let payload: any;
    try {
      payload = JSON.parse(raw);
    } catch {
      return;
    }

    this.notify("predictionStatus", payload);
    // Backend emits lowercase status values ("completed"/"failed"/"running"/"queued" — see
    // PredictionStatus.dbValue in the Kotlin backend), so match case-insensitively. The previous
    // strict `=== "COMPLETED"` check never fired, so "predictionCompleted" listeners went silent.
    const status = typeof payload?.status === "string" ? payload.status : "";
    if (status.toLowerCase() === "completed" || status.toLowerCase() === "success") {
      this.notify("predictionCompleted", payload);
    }
    if (status) {
      this.notify(status, payload);
    }
  }

  private notify(event: string, data: any) {
    this.listeners.get(event)?.forEach((callback) => callback(data));
  }

  public disconnect() {
    this.manuallyClosed = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
    this.currentUrl = null;
    this.currentToken = null;
  }

  /** The backend handler doesn't consume inbound messages, so this is a no-op kept for API compatibility. */
  public emit(event: string, data: any) {
    console.debug(`socketService.emit("${event}") ignored — server accepts no inbound messages`, data);
  }

  public on(event: string, callback: Listener) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);
  }

  public off(event: string, callback: Listener) {
    this.listeners.get(event)?.delete(callback);
  }
}

export const socketService = new SocketService();
