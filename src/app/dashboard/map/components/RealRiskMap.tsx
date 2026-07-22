'use client';

import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, CircleMarker, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Layers, MapPin, Eye, Compass } from 'lucide-react';
import { Alert, AlertLevel, Region, WeatherReport, CropHealthReport } from '@/types';

// Map tile layers
const MAP_LAYERS = {
  satellite: {
    name: 'Satellite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community',
  },
  voyager: {
    name: 'Terrain / Light',
    url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
  },
  osm: {
    name: 'Streets',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  },
  dark: {
    name: 'Dark Mode',
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
  },
};

const levelColors: Record<AlertLevel | 'none', string> = {
  critical: '#ef4444',
  high: '#f97316',
  medium: '#eab308',
  low: '#22c55e',
  none: '#6b7280',
};

// Component to handle map pan/zoom dynamically
function MapController({ center, zoom }: { center: [number, number]; zoom: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, zoom, { animate: true });
  }, [center, zoom, map]);
  return null;
}

interface RealRiskMapProps {
  regionAlerts: Array<{
    region: Region;
    topAlert?: Alert;
    weather?: WeatherReport;
    health?: CropHealthReport;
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
  const defaultCenter: [number, number] = [9.082, 8.6753]; // Center of Nigeria

  // Helper to create dynamic HTML Leaflet divIcon
  const createCustomIcon = (
    name: string,
    alertCount: number,
    level?: AlertLevel,
    isSelected?: boolean
  ) => {
    const color = level ? levelColors[level] : levelColors.none;
    const isCritical = level === 'critical';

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
          ${name.split(' ')[0]}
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

      {/* Map Container */}
      <MapContainer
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
          const isSelected = selectedRegionId === region.id;
          const icon = createCustomIcon(region.name, alertCount, topAlert?.level, isSelected);

          return (
            <React.Fragment key={region.id}>
              {/* Optional Outer Heat Circle */}
              {topAlert?.level && (
                <CircleMarker
                  center={[lat, lng]}
                  radius={topAlert.level === 'critical' ? 24 : topAlert.level === 'high' ? 18 : 14}
                  pathOptions={{
                    color: levelColors[topAlert.level],
                    fillColor: levelColors[topAlert.level],
                    fillOpacity: 0.15,
                    weight: 1,
                  }}
                />
              )}

              <Marker
                position={[lat, lng]}
                icon={icon}
                eventHandlers={{
                  click: () => onSelectRegion(isSelected ? null : region.id),
                }}
              >
                <Popup className="custom-leaflet-popup">
                  <div className="p-2 space-y-2 min-w-[200px]">
                    <div className="flex items-center justify-between border-b pb-1.5">
                      <span className="font-bold text-stone-900 text-sm">{region.name}</span>
                      <span className="text-xs text-stone-500 font-mono">{region.district}</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="bg-stone-50 p-2 rounded border">
                        <span className="text-stone-400 block text-[10px]">Alert Level</span>
                        <span
                          className="font-bold capitalize"
                          style={{ color: topAlert?.level ? levelColors[topAlert.level] : '#78716c' }}
                        >
                          {topAlert?.level || 'Normal'}
                        </span>
                      </div>
                      <div className="bg-stone-50 p-2 rounded border">
                        <span className="text-stone-400 block text-[10px]">Active Alerts</span>
                        <span className="font-bold text-stone-800">{alertCount}</span>
                      </div>
                    </div>

                    <button
                      onClick={() => onSelectRegion(region.id)}
                      className="w-full mt-2 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-lg transition-colors text-center block"
                    >
                      View Region Details
                    </button>
                  </div>
                </Popup>
              </Marker>
            </React.Fragment>
          );
        })}
      </MapContainer>

      {/* Global CSS for animation */}
      <style jsx global>{`
        @keyframes ping {
          75%, 100% {
            transform: scale(2);
            opacity: 0;
          }
        }
      `}</style>
    </div>
  );
}
