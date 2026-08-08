'use client';

import React, { useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Polygon, Tooltip, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

/**
 * Read-only map of the farms being registered, shown on the Review step so the plot boundaries can
 * be checked before saving rather than discovered on the directory afterwards.
 *
 * Imported through next/dynamic with ssr:false — Leaflet touches `window` at module scope.
 */

export interface ReviewFarm {
  label: string;
  latitude?: number | null;
  longitude?: number | null;
  boundary?: { lat: number; lng: number }[];
  photoCoords?: { lat: number; lng: number } | null;
}

// Leaflet's default marker icon resolves its PNGs against the page URL, which breaks under a
// bundler. Points are drawn as divIcons instead so nothing needs to be served.
const dot = (colour: string) =>
  L.divIcon({
    className: '',
    html: `<span style="display:block;width:12px;height:12px;border-radius:9999px;background:${colour};border:2px solid white;box-shadow:0 0 0 1px rgba(0,0,0,.25)"></span>`,
    iconSize: [12, 12],
    iconAnchor: [6, 6],
  });

function FitAll({ bounds }: { bounds: [number, number][] }) {
  const map = useMap();
  React.useEffect(() => {
    if (bounds.length === 0) return;
    if (bounds.length === 1) map.setView(bounds[0], 15);
    else map.fitBounds(bounds, { padding: [30, 30] });
  }, [map, bounds]);
  return null;
}

export default function FarmReviewMap({ farms }: { farms: ReviewFarm[] }) {
  // Every point that should influence the viewport: plot centres and boundary vertices.
  const allPoints = useMemo(() => {
    const pts: [number, number][] = [];
    farms.forEach((f) => {
      if (typeof f.latitude === 'number' && typeof f.longitude === 'number') pts.push([f.latitude, f.longitude]);
      (f.boundary ?? []).forEach((p) => pts.push([p.lat, p.lng]));
    });
    return pts;
  }, [farms]);

  if (allPoints.length === 0) {
    return (
      <div className="h-48 w-full rounded-xl border border-line bg-subtle flex items-center justify-center">
        <p className="text-xs text-muted">No plot coordinates captured yet.</p>
      </div>
    );
  }

  return (
    <MapContainer
      center={allPoints[0]}
      zoom={14}
      scrollWheelZoom={false}
      className="h-64 w-full rounded-xl z-0"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FitAll bounds={allPoints} />

      {farms.map((farm, i) => {
        const boundary = (farm.boundary ?? []).map((p) => [p.lat, p.lng] as [number, number]);
        return (
          <React.Fragment key={i}>
            {boundary.length >= 3 && (
              <Polygon positions={boundary} pathOptions={{ color: '#10b981', weight: 2, fillOpacity: 0.15 }}>
                <Tooltip>{farm.label}</Tooltip>
              </Polygon>
            )}
            {typeof farm.latitude === 'number' && typeof farm.longitude === 'number' && (
              <Marker position={[farm.latitude, farm.longitude]} icon={dot('#059669')}>
                <Tooltip>{farm.label}</Tooltip>
              </Marker>
            )}
            {/* Where the photo was actually taken, when EXIF carried GPS. Drawn separately and in a
                different colour: a photo taken far from the plot is the thing worth noticing here,
                and merging the two would hide exactly that. */}
            {farm.photoCoords && (
              <Marker position={[farm.photoCoords.lat, farm.photoCoords.lng]} icon={dot('#f59e0b')}>
                <Tooltip>{farm.label} — photo location</Tooltip>
              </Marker>
            )}
          </React.Fragment>
        );
      })}
    </MapContainer>
  );
}
