import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Polygon, Polyline, Circle, ZoomControl, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MIN_PLOT_CORNERS, calculatePolygonArea, distanceMeters, isPointInPolygon } from '@/lib/utils/geo-calculator';
import exifr from 'exifr';
import { MapPin, XCircle, CheckCircle, Info, Image as ImageIcon, Maximize2, Minimize2 } from 'lucide-react';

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
  /**
   * Controls floated over the map tile itself. Taken as a slot rather than built here because the
   * GPS state belongs to the caller — but the POSITION has to be decided here, since only this
   * component knows where the tile actually starts. Placing it in the caller put the toolbar over
   * this component's header instead of over the map.
   */
  mapOverlay?: React.ReactNode;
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

/**
 * Leaflet caches the container size at init and on resize events only — growing the container from
 * CSS leaves it rendering tiles for the old box (grey gaps, clicks landing on the wrong latlng).
 * The delay lets the CSS box settle before the measurement.
 */
function ResizeOnToggle({ expanded }: { expanded: boolean }) {
  const map = useMap();
  useEffect(() => {
    const t = setTimeout(() => map.invalidateSize(), 220);
    return () => clearTimeout(t);
  }, [expanded, map]);
  return null;
}

/**
 * Corner pins, numbered in the order they were dropped — walking a boundary means knowing which
 * corner you are on and which way round you are going.
 *
 * A DivIcon rather than Leaflet's default marker PNG: the PNG was fetched from unpkg at runtime (a
 * CDN round-trip on a field phone), and Leaflet transforms the icon element itself for positioning,
 * so an animation applied to it fights the map. The styled span INSIDE the div is free to animate.
 * Cached per number so re-rendering on every GPS tick doesn't rebuild the element and replay the
 * drop animation.
 */
const cornerIcons: Record<number, L.DivIcon> = {};
const cornerIcon = (n: number): L.DivIcon =>
  (cornerIcons[n] ??= new L.DivIcon({
    className: '',
    html: `<span class="farm-pin">${n}</span>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
  }));

/** Where the photo was taken. Amber and unnumbered — it is evidence, not a corner of the plot. */
const photoIcon = new L.DivIcon({
  className: '',
  html: `<span class="farm-photo-pin"></span>`,
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

/**
 * The surveyor's own position. Deliberately NOT the plot pin: a pulsing blue dot is the convention
 * every mapping app uses for "you are here", so it reads as a reference point rather than as
 * another boundary vertex somebody might think they placed.
 */
const liveIcon = new L.DivIcon({
  className: '',
  // The ring pulses outward on a loop: on a map that is mostly still, motion is what tells the
  // surveyor the fix is LIVE rather than the last known position frozen on screen.
  html: `<span class="farm-live"><i></i></span>`,
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

/**
 * Basemaps, all key-free. Satellite is the one that earns its place: field boundaries are visible
 * from imagery and invisible on a street map, so tracing a plot is guesswork without it.
 */
const MAP_STYLES = [
  {
    id: 'map', label: 'Map',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    swatch: 'linear-gradient(135deg,#e8eadf,#cfd8c3)',
  },
  {
    id: 'satellite', label: 'Satellite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri, Maxar, Earthstar Geographics',
    swatch: 'linear-gradient(135deg,#2f4f2f,#1c3a1c)',
  },
  {
    id: 'terrain', label: 'Terrain',
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: 'Map data: &copy; OpenStreetMap contributors, SRTM | Style: &copy; OpenTopoMap (CC-BY-SA)',
    swatch: 'linear-gradient(135deg,#d9cfa8,#a89b6a)',
  },
] as const;

const STYLE_KEY = 'farm-map-style';

/** Metres while the number still means something on foot, kilometres once it doesn't. */
const formatDistance = (m: number): string => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(2)} km`);

function MapEvents({ onAddPoint, readOnly }: { onAddPoint: (pt: Coordinate) => void, readOnly?: boolean }) {
  useMapEvents({
    click(e) {
      if (readOnly) return;
      onAddPoint({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });
  return null;
}

export const FarmMapper = React.memo(function FarmMapper({ initialCoordinates = [], onCoordinatesChange, onAreaCalculated, farmPhotoUrl, externalPhotoCoords, focus, readOnly, livePosition, mapOverlay, mapHeightClass = 'h-56 sm:h-64' }: FarmMapperProps) {
  const [points, setPoints] = useState<Coordinate[]>(initialCoordinates);
  // Only what can't be computed is stored: the EXIF coords read out of the photo file. Area,
  // effective photo coords and the inside/outside verdict are all pure functions of the polygon and
  // the props, so they are derived during render instead of being copied into state by effects that
  // each cost an extra render pass (and briefly showed a stale verdict for the previous plot).
  const [exifCoords, setExifCoords] = useState<Coordinate | null>(null);

  const area = points.length >= 3 ? calculatePolygonArea(points) : 0;
  const photoCoords: Coordinate | null =
    externalPhotoCoords && Number.isFinite(externalPhotoCoords.lat) && Number.isFinite(externalPhotoCoords.lng)
      ? { lat: externalPhotoCoords.lat, lng: externalPhotoCoords.lng }
      : exifCoords;
  const isPhotoValid: boolean | null =
    photoCoords && points.length >= 3 ? isPointInPolygon(photoCoords, points) : null;
  // Live readouts for the edge currently being walked. Both are derived from the same preview
  // geometry the dashed trace draws, so the numbers can never disagree with the line on screen.
  const tracing = !readOnly && livePosition && points.length > 0 ? livePosition : null;
  const walkedFromLast = tracing ? distanceMeters(points[points.length - 1], tracing) : null;
  const previewArea = tracing && points.length >= 2 ? calculatePolygonArea([...points, tracing]) : null;
  // Remembered across plots and sessions: someone mapping farms all day picks satellite once, not
  // once per plot card.
  const [styleId, setStyleId] = useState<string>(() => {
    if (typeof window === 'undefined') return 'satellite';
    return window.localStorage.getItem(STYLE_KEY) || 'satellite';
  });
  const [layersOpen, setLayersOpen] = useState(false);
  const mapStyle = MAP_STYLES.find((m) => m.id === styleId) ?? MAP_STYLES[1];
  const pickStyle = (id: string) => {
    setStyleId(id);
    setLayersOpen(false);
    if (typeof window !== 'undefined') window.localStorage.setItem(STYLE_KEY, id);
  };
  // Tracing a plot boundary on a phone through a 14rem-tall strip means zooming out until the
  // corners are pixels apart. Expanding hands the whole screen to the tile while the surveyor is
  // dropping pins, then gives the form back.
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!expanded) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setExpanded(false); };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [expanded]);

  // Keep the latest area callback in a ref so the effect below can depend ONLY on `points`. Callers
  // (e.g. FarmDraftCard) pass a fresh inline closure every render; if the effect depended on the
  // callback identity, calling it would setState in the parent → re-render → new closure → effect
  // re-runs → "Maximum update depth exceeded". (onCoordinatesChange is fired from click handlers,
  // not an effect, so it doesn't need this treatment.)
  const onAreaCalculatedRef = useRef(onAreaCalculated);
  useEffect(() => {
    onAreaCalculatedRef.current = onAreaCalculated;
  });

  // Tell the parent when the area changes. The value itself is derived above, not stored — an
  // effect that only reports outward is exactly what effects are for.
  useEffect(() => {
    onAreaCalculatedRef.current(area);
  }, [area]);

  // Photo GPS from legacy client-side exifr, used ONLY when the server didn't supply coords
  // (see `photoCoords` above, which prefers the authoritative server values). The setState here is
  // after an await — it reports the result of an async external read, not a synchronous cascade.
  useEffect(() => {
    if (externalPhotoCoords && Number.isFinite(externalPhotoCoords.lat) && Number.isFinite(externalPhotoCoords.lng)) {
      return; // server coords win; nothing to extract
    }
    let cancelled = false;
    async function extractExif() {
      if (!farmPhotoUrl) {
        if (!cancelled) setExifCoords(null);
        return;
      }
      try {
        const gps = await exifr.gps(farmPhotoUrl);
        if (cancelled) return;
        setExifCoords(gps?.latitude && gps?.longitude ? { lat: gps.latitude, lng: gps.longitude } : null);
      } catch (err) {
        console.error("Error extracting EXIF data from photo", err);
        if (!cancelled) setExifCoords(null);
      }
    }
    extractExif();
    return () => { cancelled = true; };
  }, [farmPhotoUrl, externalPhotoCoords?.lat, externalPhotoCoords?.lng]);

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
          <p>
            Click on the map to drop a pin on each corner of the farm — at least {MIN_PLOT_CORNERS} are
            required, and more for an irregular plot. The farm area is calculated automatically.
            {points.length > 0 && (
              <span className={`ml-1 font-semibold ${points.length >= MIN_PLOT_CORNERS ? 'text-primary' : 'text-amber-600'}`}>
                {points.length} corner{points.length === 1 ? '' : 's'} placed
                {points.length < MIN_PLOT_CORNERS ? ` — ${MIN_PLOT_CORNERS - points.length} to go.` : '.'}
              </span>
            )}
          </p>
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

      {/* Expanded pins the tile to `inset-0`. Inside a SlideOverPanel that resolves against the
          panel (framer-motion leaves a transform on it, which makes it the containing block) rather
          than the viewport — which is the same thing on a phone, where the drawer IS the screen,
          and still the largest available box on desktop. */}
      <div className={`w-full overflow-hidden ${expanded
        ? 'fixed inset-0 z-[2000] rounded-none border-0'
        : `${mapHeightClass} relative z-0 rounded-2xl border border-line shadow-inner`}`}>
        {/* Expanded covers the card's own header, so the pin controls and the running area have to
            come along — otherwise the surveyor has to collapse the map to undo a misplaced pin.
            Top inset respects the notch; the phone's status bar sits over a fixed element. */}
        {expanded ? (
          <div className="absolute inset-x-0 top-0 z-[1000] flex items-center gap-2 border-b border-line bg-surface/95 px-3 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] shadow backdrop-blur">
            <span className="text-xs font-semibold text-content">
              {points.length >= 3 ? `${area} ha` : `${points.length} pin${points.length === 1 ? '' : 's'}`}
            </span>
            {!readOnly && (
              <>
                <button
                  type="button"
                  onClick={handleRemoveLast}
                  disabled={points.length === 0}
                  className="rounded-lg border border-line px-2.5 py-1 text-[11px] font-semibold text-muted disabled:opacity-40"
                >
                  Undo
                </button>
                <button
                  type="button"
                  onClick={handleClear}
                  disabled={points.length === 0}
                  className="rounded-lg border border-rose-200 px-2.5 py-1 text-[11px] font-semibold text-rose-600 disabled:opacity-40"
                >
                  Clear
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-[11px] font-semibold text-white"
            >
              <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" /> Done
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setExpanded(true)}
            title="Expand map"
            aria-label="Expand map"
            className="absolute right-3 top-3 z-[1000] flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface/95 text-content shadow-lg backdrop-blur hover:bg-subtle transition-colors"
          >
            <Maximize2 className="h-4 w-4" aria-hidden="true" />
          </button>
        )}

        {/* Live readouts for the edge being walked, top-left — the only free corner of the tile, and
            clear of the expanded header (which owns the top strip). Not aria-live: these change on
            every GPS fix, and narrating a metre-by-metre count is unusable. */}
        {tracing && (
          <div className={`pointer-events-none absolute left-3 z-[1000] flex flex-col items-start gap-1.5 animate-fade-in ${expanded ? 'top-16' : 'top-3'}`}>
            {walkedFromLast !== null && (
              <span className="rounded-full bg-surface/95 px-2.5 py-1 text-[11px] font-semibold text-content shadow-lg backdrop-blur">
                {formatDistance(walkedFromLast)} from corner {points.length}
              </span>
            )}
            {/* The area the plot WOULD have if the next pin went down here. Deliberately distinct
                from the committed "Calculated Area" card below the map: this one moves with them. */}
            {previewArea !== null && (
              <span className="rounded-full border border-primary/25 bg-primary-soft/95 px-2.5 py-1 text-[11px] font-semibold text-primary-strong shadow-lg backdrop-blur">
                ≈ {previewArea} ha if pinned here
              </span>
            )}
          </div>
        )}

        {/* Above Leaflet's panes, which top out at z-index 800 — anything lower draws UNDER the
            tiles and cannot be clicked. pointer-events-none on the rail so its transparent gutter
            does not swallow map clicks; the controls themselves re-enable it. */}
        {/* Google's arrangement: basemap picker bottom-LEFT, locate bottom-RIGHT sitting above the
            zoom buttons. Nothing sits over the middle of the tile, which is the part being worked
            on — the previous top-centre stack covered exactly what the surveyor was tracing. */}
        <div className="pointer-events-none absolute bottom-3 left-3 z-[1000]">
          {layersOpen && (
            <div className="pointer-events-auto mb-2 flex gap-2 rounded-xl border border-line bg-surface/95 p-2 shadow-lg backdrop-blur">
              {MAP_STYLES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => pickStyle(m.id)}
                  className={`flex flex-col items-center gap-1 rounded-lg p-1 transition-colors ${m.id === styleId ? 'ring-2 ring-primary' : 'hover:bg-subtle'}`}
                >
                  <span className="h-9 w-12 rounded-md border border-line" style={{ background: m.swatch }} />
                  <span className="text-[10px] font-semibold text-content">{m.label}</span>
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={() => setLayersOpen((o) => !o)}
            title="Change map style"
            aria-expanded={layersOpen}
            className="pointer-events-auto flex items-center gap-1.5 rounded-lg border border-line bg-surface/95 px-2.5 py-1.5 text-[11px] font-semibold text-content shadow-lg backdrop-blur hover:bg-subtle transition-colors"
          >
            <span className="h-4 w-6 rounded border border-line" style={{ background: mapStyle.swatch }} />
            {mapStyle.label}
          </button>
        </div>

        {mapOverlay && (
          <div className="pointer-events-none absolute bottom-3 right-3 z-[1000] flex flex-col items-end gap-2 pb-20">
            {mapOverlay}
          </div>
        )}
        <MapContainer center={center} zoom={13} zoomControl={false} style={{ height: '100%', width: '100%' }}>
          <ZoomControl position="bottomright" />
          <TileLayer
            key={mapStyle.id}
            url={mapStyle.url}
            attribution={mapStyle.attribution}
          />
          
          <MapEvents onAddPoint={handleAddPoint} readOnly={readOnly} />
          <RecenterMap focus={focus} />
          <ResizeOnToggle expanded={expanded} />

          {/* Render markers for each clicked point */}
          {points.map((pt, idx) => (
            <Marker key={idx} position={[pt.lat, pt.lng]} icon={cornerIcon(idx + 1)} />
          ))}

          {/* Render polygon if 3 or more points exist */}
          {points.length >= 3 && (
            <Polygon
              positions={points.map(pt => [pt.lat, pt.lng]) as [number, number][]}
              pathOptions={{ color: '#10b981', fillColor: '#34d399', fillOpacity: 0.4, weight: 3 }}
            />
          )}

          {/* The rubber band: a dashed edge running from the last corner to wherever the surveyor is
              standing, redrawn on every GPS fix so the boundary visibly trails them around the plot.
              Dashed and marching, never solid — solid is what a COMMITTED edge looks like, and this
              one is only a proposal until they drop the next pin. Past two corners it closes back to
              corner 1, so what is previewed is the actual plot they would get, not just a leg. */}
          {!readOnly && livePosition && points.length > 0 && (
            points.length >= 2 ? (
              <Polygon
                positions={[...points, livePosition].map((p) => [p.lat, p.lng]) as [number, number][]}
                pathOptions={{ className: 'farm-trace', color: '#10b981', weight: 2, dashArray: '8 10', fillColor: '#34d399', fillOpacity: 0.08 }}
              />
            ) : (
              <Polyline
                positions={[[points[0].lat, points[0].lng], [livePosition.lat, livePosition.lng]]}
                pathOptions={{ className: 'farm-trace', color: '#10b981', weight: 2, dashArray: '8 10' }}
              />
            )
          )}

          {/* Render marker for photo EXIF location if available */}
          {photoCoords && (
             <Marker position={[photoCoords.lat, photoCoords.lng]} icon={photoIcon} />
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
