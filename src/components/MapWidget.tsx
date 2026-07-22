'use client';

import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, CircleMarker, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { Layers, Activity, Leaf, Bug, Users, Info } from 'lucide-react';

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

const NIGERIA_STATE_COORDS: Record<string, { lat: number; lng: number }> = {
  'Kano State': { lat: 11.9964, lng: 8.5167 },
  'Kano': { lat: 11.9964, lng: 8.5167 },
  'Kaduna State': { lat: 10.5105, lng: 7.4165 },
  'Kaduna': { lat: 10.5105, lng: 7.4165 },
  'Benue State': { lat: 7.7337, lng: 8.5214 },
  'Benue': { lat: 7.7337, lng: 8.5214 },
  'Plateau State': { lat: 9.2182, lng: 9.5179 },
  'Plateau': { lat: 9.2182, lng: 9.5179 },
  'Oyo State': { lat: 7.843, lng: 3.9368 },
  'Oyo': { lat: 7.843, lng: 3.9368 },
  'Ogun State': { lat: 7.1604, lng: 3.3483 },
  'Ogun': { lat: 7.1604, lng: 3.3483 },
  'Kebbi State': { lat: 12.4539, lng: 4.1975 },
  'Kebbi': { lat: 12.4539, lng: 4.1975 },
  'Sokoto State': { lat: 13.0627, lng: 5.2339 },
  'Sokoto': { lat: 13.0627, lng: 5.2339 },
  'Niger State': { lat: 10.0, lng: 6.0 },
  'Niger': { lat: 10.0, lng: 6.0 },
  'Enugu State': { lat: 6.4584, lng: 7.5464 },
  'Enugu': { lat: 6.4584, lng: 7.5464 },
  'Cross River State': { lat: 5.8702, lng: 8.5988 },
  'Cross River': { lat: 5.8702, lng: 8.5988 },
  'Borno State': { lat: 11.8333, lng: 13.15 },
  'Borno': { lat: 11.8333, lng: 13.15 },
  'Taraba State': { lat: 7.8704, lng: 10.774 },
  'Taraba': { lat: 7.8704, lng: 10.774 },
  'Adamawa State': { lat: 9.3265, lng: 12.3984 },
  'Adamawa': { lat: 9.3265, lng: 12.3984 },
  'Jigawa State': { lat: 12.228, lng: 9.5616 },
  'Jigawa': { lat: 12.228, lng: 9.5616 },
};

interface Region {
  id: string;
  name: string;
  district: string;
  coordinates?: {
    lat: number;
    lng: number;
  };
  area_hectares?: number;
  farmers_count?: number;
  ndvi_score?: number;
}

interface MapWidgetProps {
  regions: Region[];
}

export default function MapWidget({ regions }: MapWidgetProps) {
  const [activeLayer, setActiveLayer] = useState<keyof typeof MAP_LAYERS>('voyager');
  const defaultCenter: [number, number] = [9.082, 8.6753];

  useEffect(() => {
    // Dispatch resize event so Leaflet updates container bounds correctly
    const timer = setTimeout(() => {
      window.dispatchEvent(new Event('resize'));
    }, 400);
    return () => clearTimeout(timer);
  }, []);

  // Helper to create custom HTML Leaflet divIcon
  const createCropHealthIcon = (name: string, ndviScore?: number) => {
    const score = ndviScore ?? 0.72;
    const color = score >= 0.7 ? '#10b981' : score >= 0.5 ? '#f59e0b' : '#ef4444';
    const isWarning = score < 0.5;

    const html = `
      <div style="position: relative; display: flex; align-items: center; justify-content: center; cursor: pointer;">
        ${
          isWarning
            ? `<div style="position: absolute; width: 34px; height: 34px; border-radius: 50%; background-color: ${color}; opacity: 0.35; animation: ping 1.8s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>`
            : ''
        }
        <div style="
          width: 24px;
          height: 24px;
          border-radius: 50%;
          background-color: ${color};
          border: 2.5px solid #ffffff;
          box-shadow: 0 4px 10px rgba(0,0,0,0.25);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: 800;
          font-size: 10px;
          font-family: sans-serif;
        ">
          🌾
        </div>
        <div style="
          position: absolute;
          top: 28px;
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

  if (!regions || regions.length === 0) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-stone-100 text-stone-500 rounded-xl">
        No regional crop health data available to display.
      </div>
    );
  }

  return (
    <div className="relative w-full h-full rounded-xl overflow-hidden shadow-inner border border-stone-200">
      {/* Map Layer Switcher Bar */}
      <div className="absolute top-3 right-3 z-[400] flex items-center gap-2 bg-white/90 backdrop-blur p-1.5 rounded-xl border border-stone-200 shadow-md">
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
        style={{ height: '100%', minHeight: '340px' }}
      >
        <TileLayer
          url={MAP_LAYERS[activeLayer].url}
          attribution={MAP_LAYERS[activeLayer].attribution}
          maxZoom={18}
        />

        {regions.map((region) => {
          let lat = Number(region.coordinates?.lat ?? 0);
          let lng = Number(region.coordinates?.lng ?? 0);

          if (!lat || !lng) {
            const coords = NIGERIA_STATE_COORDS[region.name] || NIGERIA_STATE_COORDS[`${region.name} State`];
            if (coords) {
              lat = coords.lat;
              lng = coords.lng;
            } else {
              lat = 9.082;
              lng = 8.6753;
            }
          }

          const icon = createCropHealthIcon(region.name, region.ndvi_score);

          return (
            <React.Fragment key={region.id}>
              <CircleMarker
                center={[lat, lng]}
                radius={16}
                pathOptions={{
                  color: (region.ndvi_score ?? 0.72) >= 0.7 ? '#10b981' : '#f59e0b',
                  fillColor: (region.ndvi_score ?? 0.72) >= 0.7 ? '#10b981' : '#f59e0b',
                  fillOpacity: 0.18,
                  weight: 1,
                }}
              />

              <Marker position={[lat, lng]} icon={icon}>
                <Popup>
                  <div className="p-2 space-y-2 min-w-[200px]">
                    <div className="flex items-center justify-between border-b pb-1.5">
                      <span className="font-bold text-stone-900 text-sm">{region.name}</span>
                      <span className="text-xs text-stone-500 font-mono">{region.district}</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="bg-stone-50 p-2 rounded border border-stone-100">
                        <span className="text-stone-400 block text-[10px] uppercase font-semibold">NDVI Index</span>
                        <span className="font-bold text-emerald-600 text-sm">
                          {(region.ndvi_score ?? 0.72).toFixed(2)}
                        </span>
                      </div>
                      <div className="bg-stone-50 p-2 rounded border border-stone-100">
                        <span className="text-stone-400 block text-[10px] uppercase font-semibold">Farmers</span>
                        <span className="font-bold text-stone-800 text-sm">
                          {(region.farmers_count || 0).toLocaleString()}
                        </span>
                      </div>
                    </div>

                    <div className="text-[11px] text-stone-500 flex justify-between items-center pt-1 border-t border-stone-100">
                      <span>Monitored Area:</span>
                      <span className="font-semibold text-stone-800">
                        {((region.area_hectares || 0) / 1000).toFixed(0)}k ha
                      </span>
                    </div>
                  </div>
                </Popup>
              </Marker>
            </React.Fragment>
          );
        })}
      </MapContainer>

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
