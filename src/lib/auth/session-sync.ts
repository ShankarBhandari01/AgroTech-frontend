"use client";

/**
 * Cross-tab session synchronisation.
 *
 * Auth state (the in-memory access token) lives per-tab, and the `auth:logout`
 * event is a per-tab window event. That means logging out or logging in inside
 * one browser tab does not automatically update other open tabs of the app.
 *
 * This module broadcasts login/logout events to every tab of the same origin
 * using the BroadcastChannel API, with a localStorage fallback for older
 * environments. Tabs subscribe and react (e.g. clear their token and redirect
 * to /login, or refresh to pick up a new session).
 */

export type SessionSyncEvent = "login" | "logout";

const CHANNEL_NAME = "agri-ews-session";
const STORAGE_KEY = "agri-ews:session-sync";

type Listener = (event: SessionSyncEvent) => void;

let channel: BroadcastChannel | null = null;

function getChannel(): BroadcastChannel | null {
  if (typeof window === "undefined") return null;
  if (channel) return channel;
  if (typeof BroadcastChannel !== "undefined") {
    channel = new BroadcastChannel(CHANNEL_NAME);
  }
  return channel;
}

/**
 * Broadcast a session event to all other tabs.
 */
export function broadcastSessionEvent(event: SessionSyncEvent): void {
  if (typeof window === "undefined") return;

  const ch = getChannel();
  if (ch) {
    ch.postMessage({ event, at: Date.now() });
    return;
  }

  // Fallback: write to localStorage so other tabs receive a `storage` event.
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ event, at: Date.now() }),
    );
  } catch {
    // ignore storage errors
  }
}

/**
 * Subscribe to session events fired by OTHER tabs. Returns an unsubscribe fn.
 */
export function subscribeToSessionEvents(listener: Listener): () => void {
  if (typeof window === "undefined") return () => {};

  const ch = getChannel();

  const onMessage = (e: MessageEvent) => {
    const data = e?.data;
    if (data && (data.event === "login" || data.event === "logout")) {
      listener(data.event);
    }
  };

  const onStorage = (e: StorageEvent) => {
    if (e.key !== STORAGE_KEY || !e.newValue) return;
    try {
      const data = JSON.parse(e.newValue);
      if (data?.event === "login" || data?.event === "logout") {
        listener(data.event);
      }
    } catch {
      // ignore parse errors
    }
  };

  if (ch) {
    ch.addEventListener("message", onMessage);
  }
  // Always listen for storage as a belt-and-suspenders fallback.
  window.addEventListener("storage", onStorage);

  return () => {
    if (ch) ch.removeEventListener("message", onMessage);
    window.removeEventListener("storage", onStorage);
  };
}
