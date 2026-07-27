'use client';

import dynamic from 'next/dynamic';
import { Loader2 } from 'lucide-react';

// Cesium touches `window`/WebGL and ships a large bundle, so the globe is loaded client-only
// (ssr:false), same pattern as the Leaflet NigeriaRiskMap.
const SentinelGlobe = dynamic(() => import('./components/SentinelGlobe'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[calc(100vh-4rem)] flex flex-col items-center justify-center bg-slate-950 text-white">
      <Loader2 className="w-8 h-8 text-emerald-400 animate-spin mb-3" />
      <span className="text-xs font-mono text-slate-300">Initializing Sentinel-2 Earth Globe…</span>
    </div>
  ),
});

export default function GlobePage() {
  return <SentinelGlobe />;
}
