'use client';

// CESIUM_BASE_URL must point at where the Cesium runtime assets (Workers/Assets/Widgets) are served
// — we copy them to /public/cesium on postinstall (see scripts/copy-cesium.mjs). Cesium reads this
// lazily when the Viewer first needs a worker, so setting it at module scope is early enough.
if (typeof window !== 'undefined') {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (window as any).CESIUM_BASE_URL = '/cesium';
}

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  Ion,
  ImageryLayer as CesiumImageryLayer,
  OpenStreetMapImageryProvider,
  UrlTemplateImageryProvider,
  WebMercatorTilingScheme,
  Resource,
  Cartesian2,
  Cartesian3,
  Cartographic,
  Color,
  Rectangle,
  NearFarScalar,
  DistanceDisplayCondition,
  Math as CesiumMath,
  ScreenSpaceEventType,
} from 'cesium';
import {
  Viewer,
  ImageryLayer,
  Entity,
  PointGraphics,
  LabelGraphics,
  ScreenSpaceEventHandler,
  ScreenSpaceEvent,
  useCesium,
} from 'resium';
import 'cesium/Build/Cesium/Widgets/widgets.css';

import { useRegionsQuery } from '@/lib/queries/dashboard/dashboard';
import { usePredictionJob } from '@/lib/hooks/usePredictionJob';
import { useMlHealth } from '@/lib/hooks/useMlHealth';

// No Cesium Ion account/token — we supply our own open base imagery (OpenStreetMap) instead of
// Cesium's default Ion/Bing layer (see docs/SENTINEL_GLOBE_PLAN.md, resolved Open Q2).
Ion.defaultAccessToken = '';

const API_BASE =
  typeof window !== 'undefined'
    ? '/api/proxy'
    : (process.env.NEXT_PUBLIC_API_URL_DEMO || process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8080/api/v1');

type Layer = 'truecolor' | 'ndvi' | 'ndwi' | 'falsecolor';

const LAYERS: { id: Layer; label: string }[] = [
  { id: 'truecolor', label: 'True Color' },
  { id: 'ndvi', label: 'NDVI' },
  { id: 'ndwi', label: 'NDWI' },
  { id: 'falsecolor', label: 'False Color' },
];

interface PickedRegion {
  name?: string;
  state?: string;
}

/**
 * Wires up all globe interaction: keeps the canvas sized to its container (responsive), sets sane
 * zoom bounds so the camera can always zoom back out to whole-earth, and handles clicks — a click on
 * a region pin runs the analysis for that region, a click on open ground runs it for that coordinate.
 * Lives inside <Viewer> so useCesium() has a viewer.
 */
function GlobeInteractions({
  onPick,
}: {
  onPick: (lat: number, lon: number, region?: PickedRegion) => void;
}) {
  const { viewer } = useCesium();

  useEffect(() => {
    if (!viewer) return;

    // The Cesium viewer IS the external system this effect exists to configure — an imperative
    // WebGL scene whose camera settings live nowhere else. react-hooks/immutability can't tell
    // that apart from mutating React-owned state, and the only alternative (forking resium to
    // accept these as props) buys nothing.
    /* eslint-disable react-hooks/immutability */
    const ctrl = viewer.scene.screenSpaceCameraController;
    ctrl.enableZoom = true;
    ctrl.enableRotate = true;
    ctrl.enableTranslate = true;
    ctrl.enableTilt = true;
    ctrl.enableLook = true;
    // Default zoom is proportional to height-above-surface, so once you get very close each wheel
    // tick out barely moves — it *feels* like you can't zoom out. Flooring the minimum distance
    // keeps the camera from ever reaching that stuck-close regime; the max lets it pull all the way
    // back to a whole-earth view.
    ctrl.minimumZoomDistance = 500; // metres
    ctrl.maximumZoomDistance = 30_000_000; // ~2.3× earth radius: full globe in view
    // Google-Earth-style momentum: a flick keeps gliding and eases to a stop instead of stopping
    // dead. 1 = frictionless, 0 = no glide.
    ctrl.inertiaSpin = 0.9;
    ctrl.inertiaTranslate = 0.9;
    ctrl.inertiaZoom = 0.85;
    // Fly to the user's home view smoothly rather than snapping on load.
    viewer.scene.globe.enableLighting = false;
    // Fewer, larger tiles = far fewer round-trips to the Sentinel tile API. Default SSE is 2 (max
    // detail); raising it to 6 roughly quarters the tiles requested per view for a small, mostly
    // imperceptible sharpness trade — the single biggest lever on globe load time. A bigger tile
    // cache keeps already-downloaded tiles around during pan/zoom so they aren't re-fetched.
    viewer.scene.globe.maximumScreenSpaceError = 6;
    viewer.scene.globe.tileCacheSize = 300;
    // Only render when the scene actually changes (camera move, tile load) instead of every frame —
    // cuts idle GPU/CPU so tile decoding isn't competing with a constant redraw.
    viewer.scene.requestRenderMode = true;
    viewer.scene.maximumRenderTimeChange = Infinity;
    viewer.camera.flyTo({
      destination: Rectangle.fromDegrees(
        2.67,
        4.24,
        14.68,
        13.89
      ),
      duration: 1.5,
    });

    /* eslint-enable react-hooks/immutability */

    // Keep the WebGL canvas matched to its container as the window/layout resizes.
    const onResize = () => viewer.resize();
    window.addEventListener('resize', onResize);
    viewer.resize();

    return () => window.removeEventListener('resize', onResize);
  }, [viewer]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handleClick = (movement: any) => {
    if (!viewer) return;

    // Was a region pin clicked? scene.pick returns the picked primitive/entity under the cursor.
    const picked = viewer.scene.pick(movement.position);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const entity: any = picked?.id;
    if (entity?.position) {
      const cart = entity.position.getValue(viewer.clock.currentTime);
      if (cart) {
        const carto = Cartographic.fromCartesian(cart);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const props: any = entity.properties;
        onPick(CesiumMath.toDegrees(carto.latitude), CesiumMath.toDegrees(carto.longitude), {
          name: entity.name,
          state: props?.state?.getValue?.(viewer.clock.currentTime),
        });
        return;
      }
    }

    // Otherwise treat it as a click on open ground.
    const cartesian = viewer.camera.pickEllipsoid(movement.position, viewer.scene.globe.ellipsoid);
    if (!cartesian) return;
    const carto = Cartographic.fromCartesian(cartesian);
    onPick(CesiumMath.toDegrees(carto.latitude), CesiumMath.toDegrees(carto.longitude));
  };

  return (
    <ScreenSpaceEventHandler>
      <ScreenSpaceEvent action={handleClick} type={ScreenSpaceEventType.LEFT_CLICK} />
    </ScreenSpaceEventHandler>
  );
}

/** Small floating zoom controls, since the default Ion navigation help/zoom widgets are disabled. */
function ZoomControls() {
  const { viewer } = useCesium();

  // Eased, animated zoom (easeOutCubic over ~380ms) so the buttons glide like Google Earth instead
  // of snapping. `zoomIn`/`zoomOut` are instant, so we step toward a target height per frame.
  const smoothZoom = (zoomingIn: boolean) => {
    if (!viewer) return;
    const cam = viewer.camera;
    const startH = cam.positionCartographic.height;
    const targetH = Math.min(Math.max(zoomingIn ? startH * 0.45 : startH * 2.2, 600), 30_000_000);
    const duration = 380;
    const t0 = performance.now();
    const ease = (t: number) => 1 - Math.pow(1 - t, 3);
    const frame = (now: number) => {
      const t = Math.min(1, (now - t0) / duration);
      const desired = startH + (targetH - startH) * ease(t);
      const delta = desired - cam.positionCartographic.height;
      if (delta < 0) cam.zoomIn(-delta);
      else cam.zoomOut(delta);
      if (t < 1) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  };

  const reset = () => {
    viewer?.camera.flyHome(1.5);
  };

  const btn =
    'w-9 h-9 flex items-center justify-center rounded-lg bg-slate-900/85 backdrop-blur border border-slate-700 text-white text-lg font-bold hover:bg-slate-800 transition shadow-lg';

  return (
    <div className="absolute bottom-4 left-4 z-10 flex flex-col gap-2">
      <button className={btn} onClick={() => smoothZoom(true)} title="Zoom in" aria-label="Zoom in">+</button>
      <button className={btn} onClick={() => smoothZoom(false)} title="Zoom out" aria-label="Zoom out">−</button>
      <button className={`${btn} text-xs`} onClick={reset} title="Reset view" aria-label="Reset view">⌂</button>
    </div>
  );
}

export default function SentinelGlobe() {
  const [layer, setLayer] = useState<Layer>('truecolor');
  const [date, setDate] = useState<string>(''); // '' => backend serves the latest trailing window
  const [opacity, setOpacity] = useState<number>(1);
  const [picked, setPicked] = useState<{ lat: number; lon: number } | null>(null);
  const [panelOpen, setPanelOpen] = useState<boolean>(true);

  const { data: regionsData } = useRegionsQuery();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const regions: any[] = Array.isArray(regionsData) ? regionsData : [];

  // Click-to-analyze: picking a coordinate fires the coldstart prediction (shared with the
  // crop-health analyzer) and streams the result over the WebSocket. We pre-check service
  // readiness (event-driven, no polling) so a click on a down service surfaces a banner instead of
  // spinning up a doomed job.
  const job = usePredictionJob();
  const { available: mlAvailable, refresh: recheckMl } = useMlHealth();
  const onPick = (lat: number, lon: number, region?: PickedRegion) => {
    setPicked({ lat, lon });
    if (mlAvailable === false) return; // gated; the banner explains why
    job.run({ latitude: lat, longitude: lon, state: region?.state ?? region?.name });
  };

  // Open base layer (no Ion). Built once.
  const baseLayer = useMemo(
    () =>
      new CesiumImageryLayer(
        new OpenStreetMapImageryProvider({ url: 'https://tile.openstreetmap.org/' })
      ),
    []
  );

  // Sentinel-2 raster layer, fetched through our own same-origin /api/proxy: the session cookie
  // rides along automatically and the proxy attaches the Authorization header server-side, so no
  // token is needed in this component at all. Only the non-secret layer/date live in the URL.
  const sentinelProvider = useMemo(() => {
    const qs = new URLSearchParams({ layer });
    if (date) qs.set('date', date);
    const resource = new Resource({
      url: `${API_BASE}/gis/sentinel/tiles/{z}/{x}/{y}.png?${qs.toString()}`,
    });
    return new UrlTemplateImageryProvider({
      url: resource,
      tilingScheme: new WebMercatorTilingScheme(),
      // minimumLevel MUST stay low: Cesium loads *every* tile at the minimum level that covers the
      // view, and its docs warn to keep that count <=4. Setting it to 6 (4096 tiles) made a zoomed-
      // out globe request a blanket of level-6 tiles at once — the slow-load / tile storm. At level 0
      // the backend returns a tiny transparent PNG instantly for z<6, so low zoom is cheap; real
      // imagery only kicks in once the camera is close enough to ask for level 6+.
      minimumLevel: 10,
      maximumLevel: 22,
      rectangle: Rectangle.fromDegrees(
        2.67,   // west
        4.24,   // south
        14.68,  // east
        13.89   // north
      ),
    });
  }, [layer, date]);

  return (
    <div className="relative w-full h-[calc(100vh-4rem)] bg-slate-950">
      <Viewer
        style={{ width: '100%', height: '100%' }}
        baseLayer={baseLayer}
        baseLayerPicker={false}
        geocoder={false}
        homeButton={false}
        sceneModePicker={false}
        navigationHelpButton={false}
        animation={false}
        timeline={false}
        fullscreenButton={false}
        infoBox={false}
        selectionIndicator={false}
      >
        {/* key forces Cesium to rebuild the layer when the selected layer/date changes, so switching
            True Color / NDVI / NDWI / False Color (or the date) actually reloads imagery. */}
        <ImageryLayer key={`${layer}-${date}`} imageryProvider={sentinelProvider} alpha={opacity} />

        {regions.map((r) => {
          const lat = Number(r.latitude ?? r.coordinates?.lat);
          const lon = Number(r.longitude ?? r.coordinates?.lng);
          if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
          return (
            <Entity
              key={r.id ?? r.name}
              name={r.name}
              position={Cartesian3.fromDegrees(lon, lat)}
              properties={{ state: r.name }}
              description={`Click to run satellite analysis for ${r.name ?? 'this region'}.`}
            >
              {/* Marker: a bright disc that shrinks with distance so pins stay legible when zoomed
                  out but don't swamp the globe. */}
              <PointGraphics
                pixelSize={11}
                color={Color.fromCssColorString('#34d399')}
                outlineColor={Color.WHITE}
                outlineWidth={2}
                scaleByDistance={new NearFarScalar(1.5e6, 1.1, 2.0e7, 0.45)}
                disableDepthTestDistance={Number.POSITIVE_INFINITY}
              />
              {/* Region label — appears only once zoomed in enough to avoid clutter at globe scale. */}
              <LabelGraphics
                text={r.name}
                font="600 12px 'Inter', system-ui, sans-serif"
                fillColor={Color.WHITE}
                showBackground
                backgroundColor={Color.fromCssColorString('rgba(2,6,23,0.72)')}
                pixelOffset={new Cartesian2(0, -20)}
                scaleByDistance={new NearFarScalar(1.5e6, 1.0, 6.0e6, 0.6)}
                distanceDisplayCondition={new DistanceDisplayCondition(0, 3.0e6)}
                disableDepthTestDistance={Number.POSITIVE_INFINITY}
              />
            </Entity>
          );
        })}

        <GlobeInteractions onPick={onPick} />
        <ZoomControls />
      </Viewer>

      {/* Service-unavailable banner — shown before interaction so users don't click a dead feature. */}
      {mlAvailable === false && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 bg-rose-950/90 backdrop-blur border border-rose-700 text-rose-100 rounded-xl px-4 py-2 shadow-2xl">
          <span className="w-2 h-2 rounded-full bg-rose-400" />
          <span className="text-xs font-semibold">Satellite analysis service is currently unavailable.</span>
          <button
            onClick={() => recheckMl()}
            className="text-[11px] font-bold uppercase tracking-wider text-rose-200 hover:text-white border border-rose-700 rounded-md px-2 py-0.5"
          >
            Recheck
          </button>
        </div>
      )}

      {/* Controls overlay — collapsible so it never blocks the globe while interacting. */}
      {panelOpen ? (
        <div className="absolute top-4 left-4 z-10 bg-slate-900/85 backdrop-blur rounded-2xl border border-slate-700 p-4 space-y-3 text-white w-64 shadow-2xl">
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold uppercase tracking-wider text-emerald-400">Sentinel-2 Layers</div>
            <button
              onClick={() => setPanelOpen(false)}
              className="text-slate-400 hover:text-white text-xs leading-none"
              title="Hide panel"
              aria-label="Hide panel"
            >
              ✕
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {LAYERS.map((l) => (
              <button
                key={l.id}
                onClick={() => setLayer(l.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${layer === l.id ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
              >
                {l.label}
              </button>
            ))}
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Imagery date (end of window)</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-white"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Opacity — {(opacity * 100).toFixed(0)}%</label>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={opacity}
              onChange={(e) => setOpacity(Number(e.target.value))}
              className="w-full accent-emerald-500"
            />
          </div>

          <div className="text-[11px] text-slate-400 border-t border-slate-700 pt-2">
            {mlAvailable === false
              ? 'Satellite analysis is unavailable right now — try again shortly.'
              : picked
                ? `Picked: ${picked.lat.toFixed(4)}°, ${picked.lon.toFixed(4)}°`
                : 'Click a region pin or anywhere on the globe to run a satellite analysis.'}
          </div>
        </div>
      ) : (
        <button
          onClick={() => setPanelOpen(true)}
          className="absolute top-4 left-4 z-10 bg-slate-900/85 backdrop-blur rounded-xl border border-slate-700 px-3 py-2 text-xs font-bold uppercase tracking-wider text-emerald-400 shadow-2xl hover:bg-slate-800 transition"
        >
          Layers ▸
        </button>
      )}

      {/* Analysis result panel */}
      {job.status !== 'idle' && (
        <div className="absolute bottom-4 right-4 z-10 bg-slate-900/90 backdrop-blur rounded-2xl border border-slate-700 p-4 space-y-3 text-white w-72 shadow-2xl">
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold uppercase tracking-wider text-emerald-400">Field Analysis</div>
            <button onClick={job.reset} className="text-slate-400 hover:text-white text-xs">✕</button>
          </div>

          {(job.status === 'initializing' || job.status === 'processing') && (
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              Running satellite inference…
            </div>
          )}

          {job.status === 'failed' && (
            <div className="text-xs text-rose-300">{job.error ?? 'Inference failed.'}</div>
          )}

          {job.status === 'completed' && job.result && (
            <div className="grid grid-cols-2 gap-2 text-xs">
              {/* These were read at the top level, where the service has never returned them:
                  ndvi is nested under spatiotemporal_indices and yield_forecast does not exist in
                  any version, so both tiles rendered an em-dash permanently. */}
              <ResultStat label="NDVI" value={fmt(job.result.spatiotemporal_indices?.ndvi)} />
              <ResultStat label="Risk %" value={fmt(job.result.risk_score_percent)} />
              <ResultStat label="Crop health" value={fmt(job.result.crop_health?.score)} />
              <ResultStat label="Hazard" value={job.result.inference?.dominant_hazard ?? '—'} />
              {Array.isArray(job.result.top_risk_factors) && job.result.top_risk_factors.length > 0 && (
                <div className="col-span-2 text-[11px] text-slate-400 pt-1 border-t border-slate-700">
                  {job.result.top_risk_factors.slice(0, 3).join(' · ')}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ResultStat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="bg-slate-800 rounded-lg p-2">
      <div className="text-[10px] uppercase tracking-wider text-slate-400">{label}</div>
      <div className="text-sm font-bold font-mono text-white truncate">{value}</div>
    </div>
  );
}

function fmt(v: unknown): string {
  return typeof v === 'number' ? v.toFixed(2) : v == null ? '—' : String(v);
}
