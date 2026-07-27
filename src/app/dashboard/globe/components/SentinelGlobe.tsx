'use client';

// CESIUM_BASE_URL must point at where the Cesium runtime assets (Workers/Assets/Widgets) are served
// — we copy them to /public/cesium on postinstall (see scripts/copy-cesium.mjs). Cesium reads this
// lazily when the Viewer first needs a worker, so setting it at module scope is early enough.
if (typeof window !== 'undefined') {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (window as any).CESIUM_BASE_URL = '/cesium';
}

import { useMemo, useState, type ReactNode } from 'react';
import {
  Ion,
  ImageryLayer as CesiumImageryLayer,
  OpenStreetMapImageryProvider,
  UrlTemplateImageryProvider,
  WebMercatorTilingScheme,
  Cartesian3,
  Cartographic,
  Color,
  Math as CesiumMath,
  ScreenSpaceEventType,
} from 'cesium';
import {
  Viewer,
  ImageryLayer,
  Entity,
  PointGraphics,
  ScreenSpaceEventHandler,
  ScreenSpaceEvent,
  useCesium,
} from 'resium';
import 'cesium/Build/Cesium/Widgets/widgets.css';

import { useRegionsQuery } from '@/lib/queries/dashboard/dashboard';
import { getAuthRepository } from '@/lib/services';
import { usePredictionJob } from '@/lib/hooks/usePredictionJob';

// No Cesium Ion account/token — we supply our own open base imagery (OpenStreetMap) instead of
// Cesium's default Ion/Bing layer (see docs/SENTINEL_GLOBE_PLAN.md, resolved Open Q2).
Ion.defaultAccessToken = '';

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL_DEMO || process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8080/api/v1';

type Layer = 'truecolor' | 'ndvi' | 'ndwi' | 'falsecolor';

const LAYERS: { id: Layer; label: string }[] = [
  { id: 'truecolor', label: 'True Color' },
  { id: 'ndvi', label: 'NDVI' },
  { id: 'ndwi', label: 'NDWI' },
  { id: 'falsecolor', label: 'False Color' },
];

/** Picks the clicked globe coordinate and reports it up. Lives inside <Viewer> so useCesium works. */
function GlobeClickHandler({ onPick }: { onPick: (lat: number, lon: number) => void }) {
  const { viewer } = useCesium();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handleClick = (movement: any) => {
    if (!viewer) return;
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

export default function SentinelGlobe() {
  const [layer, setLayer] = useState<Layer>('truecolor');
  const [date, setDate] = useState<string>(''); // '' => backend serves the latest trailing window
  const [opacity, setOpacity] = useState<number>(1);
  const [picked, setPicked] = useState<{ lat: number; lon: number } | null>(null);

  const { data: regionsData } = useRegionsQuery();
  const regions: any[] = Array.isArray(regionsData) ? regionsData : [];

  const [token] = useState<string | null>(() => getAuthRepository().getToken());

  // Click-to-analyze: picking a coordinate fires the coldstart prediction (shared with the
  // crop-health analyzer) and streams the result over the WebSocket.
  const job = usePredictionJob();
  const onPick = (lat: number, lon: number) => {
    setPicked({ lat, lon });
    job.run({ latitude: lat, longitude: lon });
  };

  // Open base layer (no Ion). Built once.
  const baseLayer = useMemo(
    () =>
      new CesiumImageryLayer(
        new OpenStreetMapImageryProvider({ url: 'https://tile.openstreetmap.org/' })
      ),
    []
  );

  // Sentinel-2 raster layer from our Kotlin tile proxy — rebuilt when layer/date/token change.
  const sentinelProvider = useMemo(() => {
    const qs = new URLSearchParams({ layer });
    if (date) qs.set('date', date);
    if (token) qs.set('access_token', token);
    return new UrlTemplateImageryProvider({
      url: `${API_BASE}/gis/sentinel/tiles/{z}/{x}/{y}.png?${qs.toString()}`,
      tilingScheme: new WebMercatorTilingScheme(),
      // Matches the backend min/max-zoom floor so Cesium never requests tiles the API just blanks.
      minimumLevel: 6,
      maximumLevel: 15,
    });
  }, [layer, date, token]);

  return (
    <div className="relative w-full h-[calc(100vh-4rem)] bg-slate-950">
      <Viewer
        full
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
        <ImageryLayer imageryProvider={sentinelProvider} alpha={opacity} />

        {regions.map((r) => {
          const lat = Number(r.latitude ?? r.coordinates?.lat);
          const lon = Number(r.longitude ?? r.coordinates?.lng);
          if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
          return (
            <Entity key={r.id ?? r.name} name={r.name} position={Cartesian3.fromDegrees(lon, lat)}>
              <PointGraphics pixelSize={9} color={Color.CYAN} outlineColor={Color.WHITE} outlineWidth={2} />
            </Entity>
          );
        })}

        <GlobeClickHandler onPick={onPick} />
      </Viewer>

      {/* Controls overlay */}
      <div className="absolute top-4 left-4 z-10 bg-slate-900/85 backdrop-blur rounded-2xl border border-slate-700 p-4 space-y-3 text-white w-64 shadow-2xl">
        <div className="text-xs font-bold uppercase tracking-wider text-emerald-400">Sentinel-2 Layers</div>

        <div className="grid grid-cols-2 gap-2">
          {LAYERS.map((l) => (
            <button
              key={l.id}
              onClick={() => setLayer(l.id)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                layer === l.id ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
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
          {picked
            ? `Picked: ${picked.lat.toFixed(4)}°, ${picked.lon.toFixed(4)}°`
            : 'Click anywhere on the globe to run a satellite analysis.'}
        </div>
      </div>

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
              <ResultStat label="NDVI" value={fmt(job.result.ndvi)} />
              <ResultStat label="Risk %" value={fmt(job.result.risk_score_percent)} />
              <ResultStat label="Yield" value={job.result.yield_forecast ?? '—'} />
              <ResultStat label="Disease" value={job.result.disease_type ?? '—'} />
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
