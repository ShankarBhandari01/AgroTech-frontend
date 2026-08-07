'use client';

import React, { useMemo } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, Polyline, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

/**
 * The Leaflet half of the field map. Imported by FieldMapTab through next/dynamic with ssr:false —
 * Leaflet reaches for `window` at module scope, which crashes the server render otherwise. Keeping
 * it in its own file is what makes that boundary possible.
 */

export interface LivePoint {
  userId: string;
  latitude: number;
  longitude: number;
  accuracyM?: number | null;
  batteryPct?: number | null;
  recordedAt: string;
  name?: string;
}

/** Recentres only when the set of workers changes, never on every poll — otherwise the map would
 *  yank itself back every 10 seconds while an admin is panning. */
function FitToWorkers({ points, signature }: { points: LivePoint[]; signature: string }) {
  const map = useMap();
  React.useEffect(() => {
    if (points.length === 0) return;
    const bounds = points.map((p) => [p.latitude, p.longitude]) as [number, number][];
    if (bounds.length === 1) {
      map.setView(bounds[0], 14);
    } else {
      map.fitBounds(bounds, { padding: [40, 40] });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);
  return null;
}

function ageMinutes(iso: string): number {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return Number.POSITIVE_INFINITY;
  return (Date.now() - t) / 60000;
}

export default function FieldLiveMap({
  points,
  trail,
  selectedUserId,
  onSelect,
}: {
  points: LivePoint[];
  trail?: { latitude: number; longitude: number }[];
  selectedUserId?: string | null;
  onSelect?: (userId: string) => void;
}) {
  // Nigeria-ish default so an empty map is not the middle of the Atlantic.
  const centre: [number, number] = points.length
    ? [points[0].latitude, points[0].longitude]
    : [9.082, 8.6753];

  // Changing only when the worker set changes keeps FitToWorkers from re-running on every poll.
  const signature = useMemo(
    () => points.map((p) => p.userId).sort().join(','),
    [points],
  );

  const trailLine = useMemo(
    () => (trail ?? []).map((p) => [p.latitude, p.longitude] as [number, number]),
    [trail],
  );

  return (
    <MapContainer center={centre} zoom={points.length ? 12 : 6} className="h-[520px] w-full rounded-2xl z-0">
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FitToWorkers points={points} signature={signature} />

      {trailLine.length > 1 && (
        <Polyline positions={trailLine} pathOptions={{ color: '#2563eb', weight: 3, opacity: 0.7 }} />
      )}

      {points.map((p) => {
        const stale = ageMinutes(p.recordedAt) > 2;
        const selected = selectedUserId === p.userId;
        return (
          <React.Fragment key={p.userId}>
            {/* The reported accuracy drawn to scale. A dot alone implies a precision the fix does
                not have, and "the worker was at this exact spot" is the wrong thing to imply when
                someone's conduct might be judged on it. */}
            {p.accuracyM ? (
              <CircleMarker
                center={[p.latitude, p.longitude]}
                radius={Math.min(40, Math.max(6, p.accuracyM / 10))}
                pathOptions={{ color: '#10b981', weight: 1, fillOpacity: 0.08 }}
              />
            ) : null}
            <CircleMarker
              center={[p.latitude, p.longitude]}
              radius={selected ? 11 : 8}
              eventHandlers={{ click: () => onSelect?.(p.userId) }}
              pathOptions={{
                color: stale ? '#f59e0b' : '#10b981',
                fillColor: stale ? '#f59e0b' : '#10b981',
                fillOpacity: 0.9,
                weight: selected ? 3 : 2,
              }}
            >
              <Popup>
                <div className="text-xs leading-relaxed">
                  <div className="font-semibold">{p.name || p.userId.slice(0, 8)}</div>
                  <div>Last fix: {new Date(p.recordedAt).toLocaleTimeString()}</div>
                  {p.accuracyM ? <div>Accuracy: ±{Math.round(p.accuracyM)} m</div> : null}
                  {p.batteryPct != null ? <div>Battery: {p.batteryPct}%</div> : null}
                  {stale ? <div className="text-amber-600 font-medium">Position is going stale</div> : null}
                </div>
              </Popup>
            </CircleMarker>
          </React.Fragment>
        );
      })}
    </MapContainer>
  );
}
