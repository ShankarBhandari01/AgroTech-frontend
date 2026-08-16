'use client';

import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Play, Square, MapPin, AlertTriangle, Wifi, WifiOff } from 'lucide-react';
import { useCurrentShiftQuery, useShiftMutation } from '@/lib/queries/dashboard/dashboard';
import { getDashboardApiService } from '@/lib/services';
import { useRBAC } from '@/lib/core/useRBAC';
import { FieldOperations } from './FieldOperations';

/**
 * Interim, browser-based shift control.
 *
 * This is NOT the real field client. A browser stops delivering geolocation the moment the phone
 * locks or the tab is backgrounded, so this only records while the screen is on and this page is
 * open. That limitation is stated on screen rather than hidden, because a tracking UI that looks
 * like it is working when it is not is worse than none: a worker would believe their day was
 * recorded and find out otherwise when it mattered.
 *
 * The real client is the Capacitor shell with a background-geolocation plugin and a foreground
 * service. This page exists so the whole loop — start shift, post fixes, appear on the Field Map —
 * can be exercised before that lands.
 */

const FLUSH_INTERVAL_MS = 20_000;
const MAX_BUFFER = 100;

interface BufferedFix {
  latitude: number;
  longitude: number;
  accuracyM?: number;
  speedMps?: number;
  headingDeg?: number;
  recordedAt: string;
}

export default function ShiftPage() {
  const { hasRole, hasPermission } = useRBAC();
  // Same gate as the endpoint: an ADMINS role AND field:track (Authz.FIELD_TRACKING_READ).
  const isManager = hasRole(['ADMIN', 'SUPER_ADMIN', 'OWNER']) && hasPermission('field', 'track');

  // A manager opening this wants the team, not a start button for themselves. Hooks below still run
  // — they must, unconditionally — but nothing personal is rendered.
  if (isManager) {
    return (
      <div className="min-h-screen bg-app">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-8 pb-12">
          <h1 className="text-2xl font-bold text-content mb-1">Field Operations</h1>
          <p className="text-sm text-muted mb-6">
            Where the team is now, and how long they have been out.
          </p>
          <FieldOperations />
        </div>
      </div>
    );
  }

  return <MyShift />;
}

function MyShift() {
  const { data: shift, isLoading } = useCurrentShiftQuery();
  const shiftMutation = useShiftMutation();

  const [error, setError] = useState<string | null>(null);
  const [fixCount, setFixCount] = useState(0);
  const [sentCount, setSentCount] = useState(0);
  const [lastFix, setLastFix] = useState<BufferedFix | null>(null);
  const [online, setOnline] = useState(true);
  // Mirrors bufferRef's length for display. A ref's contents can't be read during render — React
  // doesn't re-render when they change, so the "waiting to send" figure silently went stale.
  const [pendingCount, setPendingCount] = useState(0);

  // Capability check as an external store rather than a setState-in-effect: the server snapshot
  // says "supported" so no error flashes during hydration on a browser that does support it.
  const geoSupported = useSyncExternalStore(
    () => () => {},
    () => 'geolocation' in navigator,
    () => true,
  );

  // Refs, not state: the watch callback and the flush timer must see the current buffer without
  // re-subscribing on every fix, and re-registering watchPosition would restart the GPS session.
  const bufferRef = useRef<BufferedFix[]>([]);
  const watchIdRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const isActive = !!shift?.open;

  /** Single writer for the buffer, so the displayed count can never drift from its contents. */
  const setBuffer = useCallback((next: BufferedFix[]) => {
    bufferRef.current = next;
    setPendingCount(next.length);
  }, []);

  const flush = useCallback(async () => {
    const batch = bufferRef.current;
    if (batch.length === 0) return;
    // Take the buffer before awaiting: fixes arriving mid-request must queue for the NEXT flush
    // rather than be dropped when this one clears it.
    setBuffer([]);
    try {
      const api = getDashboardApiService();
      const result = await api.reportLocations(batch);
      setSentCount((n) => n + (result?.stored ?? 0));
      setOnline(true);
    } catch (e: any) {
      // Put them back at the front. This is the offline case the real client handles with a local
      // SQLite queue; in a browser the best we can do is hold them in memory and retry.
      setBuffer([...batch, ...bufferRef.current].slice(-MAX_BUFFER));
      setOnline(false);
    }
  }, [setBuffer]);

  const stopWatching = useCallback(() => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (timerRef.current !== null) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  // Start/stop the GPS watch in step with the shift. Every path out of this effect clears both the
  // watch and the timer — a geolocation watch left running is a battery drain the user cannot see.
  useEffect(() => {
    if (!isActive || !geoSupported) {
      stopWatching();
      return;
    }

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const fix: BufferedFix = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracyM: pos.coords.accuracy ?? undefined,
          speedMps: pos.coords.speed ?? undefined,
          headingDeg: pos.coords.heading ?? undefined,
          recordedAt: new Date(pos.timestamp).toISOString(),
        };
        // Bounded: a long offline stretch must not grow the buffer without limit. Oldest fixes go
        // first — the recent ones matter more for a live map.
        setBuffer([...bufferRef.current, fix].slice(-MAX_BUFFER));
        setLastFix(fix);
        setFixCount((n) => n + 1);
        setError(null);
      },
      (err) => setError(err.code === err.PERMISSION_DENIED
        ? 'Location permission denied. Allow location access to record your shift.'
        : `Could not get a location fix: ${err.message}`),
      { enableHighAccuracy: true, maximumAge: 5_000, timeout: 20_000 },
    );

    timerRef.current = setInterval(flush, FLUSH_INTERVAL_MS);
    return stopWatching;
  }, [isActive, geoSupported, flush, stopWatching, setBuffer]);

  // Belt and braces on unmount: flush whatever is buffered and make certain nothing is left
  // running. React 18 runs cleanups on unmount, but a navigation away mid-shift should not lose
  // the last twenty seconds of fixes.
  useEffect(() => {
    return () => {
      stopWatching();
      void flush();
    };
  }, [flush, stopWatching]);

  const toggle = async () => {
    setError(null);
    try {
      if (isActive) {
        await flush(); // send what is buffered before the server stops accepting
        await shiftMutation.mutateAsync({ action: 'stop' });
        stopWatching();
      } else {
        await shiftMutation.mutateAsync({ action: 'start' });
      }
    } catch (e: any) {
      setError(e?.message || 'Could not change shift state.');
    }
  };

  return (
    <div className="min-h-screen bg-app">
      <div className="mx-auto max-w-xl px-4 sm:px-6 mt-10 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-content">Field shift</h1>
          <p className="text-sm text-muted mt-1">
            Your location is recorded only while a shift is open — and only while this page is on
            screen.
          </p>
        </div>

        {/* The honest limitation, stated first and not tucked away. */}
        <div className="flex items-start gap-2 p-4 rounded-2xl border border-amber-200 bg-amber-50">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <p className="text-xs text-amber-900 leading-relaxed">
            <span className="font-semibold">Keep this screen open.</span> Browsers stop reporting
            location when the phone locks or you switch apps, so recording pauses. The field app
            records in the background; this page does not.
          </p>
        </div>

        <div className="p-6 rounded-2xl border border-line bg-surface text-center">
          <div className="text-xs font-semibold uppercase tracking-widest text-muted">
            {isLoading ? 'Checking…' : isActive ? 'On shift' : 'Off shift'}
          </div>
          {isActive && shift?.startedAt && (
            <div className="text-sm text-content mt-1">
              Started {new Date(shift.startedAt).toLocaleTimeString()}
            </div>
          )}

          <button
            onClick={toggle}
            disabled={shiftMutation.isPending || isLoading}
            className={`mt-5 w-full px-6 py-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-opacity disabled:opacity-50 ${
              isActive ? 'bg-red-600 text-white' : 'bg-content text-app'
            }`}
          >
            {isActive ? <Square className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {shiftMutation.isPending ? 'Working…' : isActive ? 'End shift' : 'Start shift'}
          </button>
        </div>

        {isActive && (
          <div className="p-4 rounded-2xl border border-line bg-surface space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted">Fixes recorded</span>
              <span className="tabular-nums font-semibold text-content">{fixCount}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted">Sent to server</span>
              <span className="tabular-nums font-semibold text-content">{sentCount}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted">Waiting to send</span>
              <span className="tabular-nums font-semibold text-content">{pendingCount}</span>
            </div>
            {lastFix && (
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" /> Last fix
                </span>
                <span className="tabular-nums text-content">
                  {lastFix.latitude.toFixed(5)}, {lastFix.longitude.toFixed(5)}
                  {lastFix.accuracyM ? ` ±${Math.round(lastFix.accuracyM)}m` : ''}
                </span>
              </div>
            )}
            <div className="flex items-center gap-1.5 text-xs pt-1">
              {online ? (
                <><Wifi className="w-3.5 h-3.5 text-emerald-600" /><span className="text-muted">Uploading</span></>
              ) : (
                <><WifiOff className="w-3.5 h-3.5 text-amber-600" /><span className="text-amber-700">Offline — holding fixes, will retry</span></>
              )}
            </div>
          </div>
        )}

        {(!geoSupported || error) && (
          <div role="alert" className="p-4 rounded-2xl border border-red-200 bg-red-50 text-xs text-red-800">
            {geoSupported ? error : 'This browser cannot report location.'}
          </div>
        )}
      </div>
    </div>
  );
}
