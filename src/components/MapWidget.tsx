"use client";

import { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

// Fix Leaflet's default icon path issues with Next.js/Webpack
const icon = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

interface Region {
  id: string;
  name: string;
  district: string;
  latitude: number;
  longitude: number;
  areaHectares: number;
  farmersCount: number;
}

interface MapWidgetProps {
  regions: Region[];
}

export default function MapWidget({ regions }: MapWidgetProps) {
  // Center roughly on Kenya/East Africa based on typical data, or average of regions
  const defaultCenter: [number, number] = [0.0236, 37.9062]; 

  useEffect(() => {
    // Force a resize event after map loads to fix rendering issues
    setTimeout(() => {
      window.dispatchEvent(new Event("resize"));
    }, 500);
  }, []);

  if (!regions || regions.length === 0) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-stone-100 text-stone-500 rounded-xl">
        No regional data available to display on map.
      </div>
    );
  }

  return (
    <div className="w-full h-full rounded-xl overflow-hidden relative z-0">
      <MapContainer
        center={regions.length > 0 ? [regions[0].latitude, regions[0].longitude] : defaultCenter}
        zoom={6}
        scrollWheelZoom={false}
        className="w-full h-full"
        style={{ height: "100%", minHeight: "300px" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {regions.map((region) => (
          <Marker 
            key={region.id} 
            position={[region.latitude, region.longitude]} 
            icon={icon}
          >
            <Popup>
              <div className="p-1">
                <h3 className="font-bold text-stone-800">{region.name}</h3>
                <p className="text-sm text-stone-600 mb-1">{region.district}</p>
                <div className="grid grid-cols-2 gap-2 mt-2 text-xs">
                  <div>
                    <span className="font-semibold block">Area</span>
                    {region.areaHectares} ha
                  </div>
                  <div>
                    <span className="font-semibold block">Farmers</span>
                    {region.farmersCount}
                  </div>
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
