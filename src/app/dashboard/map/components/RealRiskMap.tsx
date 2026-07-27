'use client';

import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, CircleMarker } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { AlertLevel } from '@/types';
import { Shield, AlertTriangle, Info, MapPin, CheckCircle2, ChevronRight, Layers, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// Leaflet default icon asset fix for Next.js
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
});

// Tile Layer Configuration Options
const MAP_LAYERS = {
  voyager: {
    name: 'Carto Voyager',
    url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    attribution: '&copy; <a href="https://carto.com/">CARTO</a>',
  },
  dark: {
    name: 'Dark Matter',
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; <a href="https://carto.com/">CARTO</a>',
  },
  satellite: {
    name: 'Esri Satellite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri',
  },
};

const levelColors: Record<AlertLevel | 'warning' | 'info' | 'none', string> = {
  critical: '#ef4444',
  high: '#f97316',
  medium: '#eab308',
  low: '#3b82f6',
  warning: '#f97316',
  info: '#3b82f6',
  none: '#10b981',
};

interface RealRiskMapProps {
  regionAlerts: Array<{
    region: any;
    topAlert?: any;
    alertCount: number;
    lat: number;
    lng: number;
  }>;
  selectedRegionId: string | null;
  onSelectRegion: (id: string | null) => void;
}

export default function RealRiskMap({
  regionAlerts,
  selectedRegionId,
  onSelectRegion,
}: RealRiskMapProps) {
  const [activeLayer, setActiveLayer] = useState<keyof typeof MAP_LAYERS>('voyager');
  const [isMounted, setIsMounted] = useState(false);
  const defaultCenter: [number, number] = [9.082, 8.6753]; // Center of Nigeria

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900 text-white rounded-xl border border-slate-800">
        <Loader2 className="w-8 h-8 text-emerald-400 animate-spin mb-3" />
        <span className="text-xs font-mono text-slate-300">Loading GIS Satellite & Map Tiles...</span>
      </div>
    );
  }

  // Helper to create dynamic HTML Leaflet divIcon
  const createCustomIcon = (
    name: string,
    alertCount: number,
    level?: AlertLevel,
    isSelected?: boolean
  ) => {
    const color = level ? levelColors[level] : levelColors.none;
    const isCritical = level === 'critical';
    const safeName = typeof name === 'string' && name ? name : 'Zone';
    const shortLabel = safeName.split(' ')[0] || 'Zone';

    const html = `
      <div style="position: relative; display: flex; align-items: center; justify-content: center; cursor: pointer;">
        ${
          isCritical
            ? `<div style="position: absolute; width: 36px; height: 36px; border-radius: 50%; background-color: ${color}; opacity: 0.35; animation: ping 1.8s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>`
            : ''
        }
        <div style="
          width: ${isSelected ? '28px' : '22px'};
          height: ${isSelected ? '28px' : '22px'};
          border-radius: 50%;
          background-color: ${color};
          border: 2.5px solid #ffffff;
          box-shadow: 0 4px 10px rgba(0,0,0,0.3);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: 800;
          font-size: 11px;
          font-family: sans-serif;
          transition: transform 0.2s;
        ">
          ${alertCount > 0 ? alertCount : ''}
        </div>
        <div style="
          position: absolute;
          top: 26px;
          white-space: nowrap;
          background: rgba(255, 255, 255, 0.95);
          backdrop-filter: blur(4px);
          padding: 2px 7px;
          border-radius: 6px;
          border: 1px solid #e7e5e4;
          font-size: 11px;
          font-weight: 700;
          color: #1c1917;
          box-shadow: 0 2px 5px rgba(0,0,0,0.15);
        ">
          ${shortLabel}
        </div>
      </div>
    `;

    return L.divIcon({
      html,
      className: '',
      iconSize: [30, 30],
      iconAnchor: [15, 15],
    });
  };

  return (
    <div className="relative w-full h-full rounded-xl overflow-hidden shadow-inner border border-stone-200">
      {/* Map Control Bar (Top Right) */}
      <div className="absolute top-4 right-4 z-[400] flex items-center gap-2 bg-white/90 backdrop-blur p-1.5 rounded-xl border border-stone-200 shadow-md">
        <div className="flex items-center gap-1">
          <Layers className="w-4 h-4 text-stone-500 ml-1.5 mr-1" />
          {(Object.keys(MAP_LAYERS) as Array<keyof typeof MAP_LAYERS>).map((key) => (
            <button
              key={key}
              onClick={() => setActiveLayer(key)}
              className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-all ${
                activeLayer === key
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              {MAP_LAYERS[key].name}
            </button>
          ))}
        </div>
      </div>

      {/* Map Container with explicit key to prevent Leaflet container re-use error */}
      <MapContainer
        key={`map-container-${activeLayer}-${regionAlerts.length}`}
        center={defaultCenter}
        zoom={6}
        scrollWheelZoom={true}
        className="w-full h-full z-0"
        style={{ background: '#f5f5f4' }}
      >
        <TileLayer
          url={MAP_LAYERS[activeLayer].url}
          attribution={MAP_LAYERS[activeLayer].attribution}
          maxZoom={18}
        />

        {/* Region Markers */}
        {regionAlerts.map(({ region, topAlert, alertCount, lat, lng }) => {
          if (!lat || !lng) return null;
          const rId = region?.id || region?.region_id || 'unknown';
          const rName = region?.name || region?.region_name || 'Zone';
          const isSelected = selectedRegionId === rId;
          const icon = createCustomIcon(rName, alertCount, topAlert?.level, isSelected);

          return (
            <React.Fragment key={rId}>
              {/* Optional Outer Heat Circle */}
              {topAlert?.level === 'critical' && (
                <CircleMarker
                  center={[lat, lng]}
                  radius={25}
                  pathOptions={{
                    fillColor: levelColors.critical,
                    fillOpacity: 0.2,
                    stroke: false,
                  }}
                />
              )}

              <Marker
                position={[lat, lng]}
                icon={icon}
                eventHandlers={{
                  click: () => onSelectRegion(isSelected ? null : rId),
                }}
              >
                <Popup className="custom-popup">
                  <div className="p-1 min-w-[200px]">
                    <div className="flex items-center justify-between border-b border-stone-200 pb-2 mb-2">
                      <h4 className="font-bold text-stone-900 text-sm">{rName}</h4>
                      {topAlert ? (
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase text-white ${
                            topAlert.level === 'critical'
                              ? 'bg-red-500'
                              : topAlert.level === 'warning'
                              ? 'bg-orange-500'
                              : 'bg-blue-500'
                          }`}
                        >
                          {topAlert.level}
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full uppercase bg-emerald-100 text-emerald-800">
                          Normal
                        </span>
                      )}
                    </div>

                    {topAlert ? (
                      <div className="space-y-1 text-xs">
                        <p className="font-semibold text-stone-800">{topAlert.title}</p>
                        <p className="text-stone-500 line-clamp-2 text-[11px]">
                          {topAlert.description}
                        </p>
                      </div>
                    ) : (
                      <p className="text-xs text-stone-500">
                        No active critical alerts for this region. Sensor metrics within normal thresholds.
                      </p>
                    )}

                    <div className="mt-3 pt-2 border-t border-stone-100 flex items-center justify-between text-xs font-semibold text-emerald-600">
                      <span>View Detailed Analytics</span>
                      <ChevronRight className="w-4 h-4" />
                    </div>
                  </div>
                </Popup>
              </Marker>
            </React.Fragment>
          );
        })}
      </MapContainer>
    </div>
  );
}
