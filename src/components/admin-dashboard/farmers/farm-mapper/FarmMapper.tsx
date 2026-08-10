import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Polygon, Circle, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { calculatePolygonArea, isPointInPolygon } from '@/lib/utils/geo-calculator';
import exifr from 'exifr';
import { MapPin, XCircle, CheckCircle, Info, Image as ImageIcon } from 'lucide-react';

interface Coordinate {
  lat: number;
  lng: number;
}

interface FarmMapperProps {
  initialCoordinates?: Coordinate[];
  onCoordinatesChange: (coords: Coordinate[]) => void;
  onAreaCalculated: (areaHa: number) => void;
  farmPhotoUrl?: string; // URL of the uploaded photo for EXIF extraction (legacy path)
  /** Server-extracted EXIF GPS from the uploaded photo. When provided, this takes precedence over
   *  the legacy exifr-from-URL path — the served photo needs auth, so client-side URL EXIF can't
   *  fetch it, and the server value is authoritative anyway. */
  externalPhotoCoords?: Coordinate | null;
  /** When set (e.g. after verifying an address), pan/zoom the map to this point. */
  focus?: Coordinate | null;
  /** When true, disables adding/removing points and hides map editing controls. */
  readOnly?: boolean;
  /**
   * The surveyor's own live position, with GPS accuracy in metres. Drawn as a distinct blue dot
   * with an accuracy halo — deliberately unlike the plot markers, because it is a reference point
   * for where the person is standing, NOT part of the farm boundary being recorded.
   */
  livePosition?: { lat: number; lng: number; accuracy?: number } | null;
  /** Tailwind height classes for the map container. Defaults to a compact stacked height; the
   *  side-by-side (desktop) layout passes a taller class so the map fills its column. */
  mapHeightClass?: string;
}

/**
 * Pans the map to `focus` whenever it changes — Leaflet ignores the MapContainer `center` prop
 * after init, so recentering must go through the map instance. Lets the map "load according to the
 * location the user entered" once their address is geocoded.
 */
function RecenterMap({ focus }: { focus?: Coordinate | null }) {
  const map = useMap();
  useEffect(() => {
    if (focus && Number.isFinite(focus.lat) && Number.isFinite(focus.lng)) {
      map.setView([focus.lat, focus.lng], 15);
    }
  }, [focus?.lat, focus?.lng, map]);
  return null;
}

// Fix Leaflet's default icon path issues in Next.js
const customIcon = new L.Icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

/**
 * The surveyor's own position. Deliberately NOT the plot pin: a pulsing blue dot is the convention
 * every mapping app uses for "you are here", so it reads as a reference point rather than as
 * another boundary vertex somebody might think they placed.
 */
const liveIcon = new L.DivIcon({
  className: '',
  html: `<span style="display:block;width:16px;height:16px;border-radius:9999px;background:#3b82f6;border:3px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.25)"></span>`,
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

function MapEvents({ onAddPoint, readOnly }: { onAddPoint: (pt: Coordinate) => void, readOnly?: boolean }) {
  useMapEvents({
    click(e) {
      if (readOnly) return;
      onAddPoint({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });
  return null;
}

export const FarmMapper = React.memo(function FarmMapper({ initialCoordinates = [], onCoordinatesChange, onAreaCalculated, farmPhotoUrl, externalPhotoCoords, focus, readOnly, livePosition, mapHeightClass = 'h-56 sm:h-64' }: FarmMapperProps) {
  const [points, setPoints] = useState<Coordinate[]>(initialCoordinates);
  const [area, setArea] = useState<number>(0);
  const [photoCoords, setPhotoCoords] = useState<Coordinate | null>(null);
  const [isPhotoValid, setIsPhotoValid] = useState<boolean | null>(null);

  // Keep the latest area callback in a ref so the effect below can depend ONLY on `points`. Callers
  // (e.g. FarmDraftCard) pass a fresh inline closure every render; if the effect depended on the
  // callback identity, calling it would setState in the parent → re-render → new closure → effect
  // re-runs → "Maximum update depth exceeded". (onCoordinatesChange is fired from click handlers,
  // not an effect, so it doesn't need this treatment.)
  const onAreaCalculatedRef = useRef(onAreaCalculated);
  useEffect(() => {
    onAreaCalculatedRef.current = onAreaCalculated;
  });

  // Recompute area only when the polygon actually changes.
  useEffect(() => {
    const calculatedArea = points.length >= 3 ? calculatePolygonArea(points) : 0;
    setArea(calculatedArea);
    onAreaCalculatedRef.current(calculatedArea);
  }, [points]);

  // Photo GPS: prefer the server-extracted coords (authoritative, and works for auth-served photos);
  // fall back to legacy client-side exifr on a raw URL only when no server coords were supplied.
  useEffect(() => {
    if (externalPhotoCoords && Number.isFinite(externalPhotoCoords.lat) && Number.isFinite(externalPhotoCoords.lng)) {
      setPhotoCoords({ lat: externalPhotoCoords.lat, lng: externalPhotoCoords.lng });
      return;
    }
    async function extractExif() {
      if (!farmPhotoUrl) {
        setPhotoCoords(null);
        setIsPhotoValid(null);
        return;
      }
      try {
        const gps = await exifr.gps(farmPhotoUrl);
        if (gps && gps.latitude && gps.longitude) {
          setPhotoCoords({ lat: gps.latitude, lng: gps.longitude });
        } else {
          setPhotoCoords(null);
        }
      } catch (err) {
        console.error("Error extracting EXIF data from photo", err);
        setPhotoCoords(null);
      }
    }
    extractExif();
  }, [farmPhotoUrl, externalPhotoCoords?.lat, externalPhotoCoords?.lng]);

  // Validate if photo was taken inside polygon
  useEffect(() => {
    if (photoCoords && points.length >= 3) {
      const isValid = isPointInPolygon(photoCoords, points);
      setIsPhotoValid(isValid);
    } else {
      setIsPhotoValid(null);
    }
  }, [photoCoords, points]);

  const handleAddPoint = (point: Coordinate) => {
    const newPoints = [...points, point];
    setPoints(newPoints);
    onCoordinatesChange(newPoints);
  };

  const handleClear = () => {
    setPoints([]);
    onCoordinatesChange([]);
  };

  const handleRemoveLast = () => {
    const newPoints = points.slice(0, -1);
    setPoints(newPoints);
    onCoordinatesChange(newPoints);
  };

  // Initial center: an existing polygon's first point, else a provided focus (e.g. from a verified
  // address), else the centre of Nigeria. After init, recentering is handled by <RecenterMap>.
  const center: [number, number] = points.length > 0
    ? [points[0].lat, points[0].lng]
    : focus && Number.isFinite(focus.lat) && Number.isFinite(focus.lng)
      ? [focus.lat, focus.lng]
      : [9.0820, 8.6753];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-content flex items-center gap-2">
          <MapPin className="w-4 h-4 text-primary" /> Farm Mapping
        </h3>
        {!readOnly && (
          <div className="space-x-2">
            <button 
              type="button"
              onClick={handleRemoveLast}
              disabled={points.length === 0}
              className="text-xs px-3 py-1.5 rounded-lg border border-line text-muted hover:bg-subtle disabled:opacity-50"
            >
              Undo Last Pin
            </button>
            <button 
              type="button"
              onClick={handleClear}
              disabled={points.length === 0}
              className="text-xs px-3 py-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 disabled:opacity-50"
            >
              Clear All
            </button>
          </div>
        )}
      </div>

      {!readOnly && (
        <div className="text-xs text-muted bg-subtle p-3 rounded-xl border border-line flex items-start gap-2">
          <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
          <p>Click on the map to drop pins representing the corners of the farm. Minimum 3 pins are required to form a polygon. The farm area will be calculated automatically.</p>
        </div>
      )}

      {points.length >= 3 && (
        <div className="bg-primary-soft border border-primary/25 p-4 rounded-xl flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-primary-strong uppercase tracking-wider mb-1">Calculated Area</p>
            <p className="text-2xl font-bold text-primary-strong">{area} <span className="text-sm font-medium text-primary">hectares</span></p>
          </div>
          <CheckCircle className="w-8 h-8 text-primary opacity-20" />
        </div>
      )}

      {/* Geofencing Verification Result */}
      {farmPhotoUrl && (
        <div className={`p-4 rounded-xl border flex items-start gap-3 ${photoCoords ? (isPhotoValid ? 'bg-primary-soft border-primary/25' : 'bg-rose-50 border-rose-200') : 'bg-amber-50 border-amber-200'}`}>
          <ImageIcon className={`w-5 h-5 shrink-0 ${photoCoords ? (isPhotoValid ? 'text-primary' : 'text-rose-600') : 'text-amber-600'}`} />
          <div>
            <p className={`text-sm font-bold ${photoCoords ? (isPhotoValid ? 'text-primary-strong' : 'text-rose-800') : 'text-amber-800'}`}>
              Photo Geo-Fencing
            </p>
            <p className={`text-xs mt-1 ${photoCoords ? (isPhotoValid ? 'text-primary' : 'text-rose-600') : 'text-amber-600'}`}>
              {!photoCoords 
                ? "No GPS metadata found in the uploaded photo. Ensure the camera's location services were on." 
                : isPhotoValid 
                  ? "Verified: The farm photo was taken inside the mapped boundaries." 
                  : "Warning: The farm photo was taken OUTSIDE the mapped boundaries!"}
            </p>
          </div>
          {photoCoords && (
            <div className="ml-auto">
              {isPhotoValid ? <CheckCircle className="w-6 h-6 text-primary" /> : <XCircle className="w-6 h-6 text-rose-600" />}
            </div>
          )}
        </div>
      )}

      <div className={`${mapHeightClass} w-full rounded-2xl overflow-hidden border border-line shadow-inner relative z-0`}>
        <MapContainer center={center} zoom={13} style={{ height: '100%', width: '100%' }}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          
          <MapEvents onAddPoint={handleAddPoint} readOnly={readOnly} />
          <RecenterMap focus={focus} />

          {/* Render markers for each clicked point */}
          {points.map((pt, idx) => (
            <Marker key={idx} position={[pt.lat, pt.lng]} icon={customIcon} />
          ))}

          {/* Render polygon if 3 or more points exist */}
          {points.length >= 3 && (
            <Polygon 
              positions={points.map(pt => [pt.lat, pt.lng]) as [number, number][]} 
              pathOptions={{ color: '#10b981', fillColor: '#34d399', fillOpacity: 0.4, weight: 3 }} 
            />
          )}

          {/* Render marker for photo EXIF location if available */}
          {photoCoords && (
             <Marker position={[photoCoords.lat, photoCoords.lng]} icon={customIcon} />
          )}
          {livePosition && (
            <>
              {/* The halo is the honest part: a 500 m accuracy circle makes it obvious the fix is
                  too coarse to place a plot boundary, which a bare dot would hide. */}
              {livePosition.accuracy ? (
                <Circle
                  center={[livePosition.lat, livePosition.lng]}
                  radius={livePosition.accuracy}
                  pathOptions={{ color: '#2563eb', fillColor: '#3b82f6', fillOpacity: 0.12, weight: 1 }}
                />
              ) : null}
              <Marker position={[livePosition.lat, livePosition.lng]} icon={liveIcon} />
            </>
          )}
        </MapContainer>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2">
        {points.map((pt, idx) => (
          <div key={idx} className="bg-subtle border border-line rounded-lg p-2 text-center text-xs text-muted font-mono">
            P{idx + 1}: {pt.lat.toFixed(4)}, {pt.lng.toFixed(4)}
          </div>
        ))}
      </div>
    </div>
  );
});
