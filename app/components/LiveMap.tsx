"use client";

import { MapContainer, TileLayer, Marker, Popup, useMap, Polyline } from "react-leaflet";
import L from "leaflet";
import { useEffect } from "react";

// Helper component to handle map centering
function MapRecenter({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    if (center && typeof center[0] === 'number' && typeof center[1] === 'number' && !isNaN(center[0]) && !isNaN(center[1])) {
      console.log("Centering map to:", center);
      map.flyTo(center, 14, { duration: 1.5 });
    }
  }, [center, map]);
  return null;
}

interface Vehicle {
  id: string | number;
  name: string;
  avatar: string;
  position: [number, number];
  status: string;
}

interface LiveMapProps {
  center?: [number, number];
  vehicles?: Vehicle[];
  route?: [number, number][];
  startPos?: [number, number];
  endPos?: [number, number];
}

export default function LiveMap({ center, vehicles = [], route, startPos, endPos }: LiveMapProps) {
  // Function to create a custom circular avatar icon
  const createAvatarIcon = (avatarUrl: string, isSelected: boolean) => {
    return L.divIcon({
      className: "custom-div-icon",
      html: `
        <div class="relative group">
          <div class="h-10 w-10 rounded-full border-2 ${
            isSelected ? 'border-indigo-600 scale-125' : 'border-white'
          } overflow-hidden shadow-lg transition-all duration-300 bg-white">
            <img src="${avatarUrl}" class="h-full w-full object-cover" />
          </div>
          ${isSelected ? '<div class="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-indigo-600 rounded-full animate-ping"></div>' : ''}
        </div>
      `,
      iconSize: [40, 40],
      iconAnchor: [20, 20],
    });
  };

  const createMarkerIcon = (color: string, type: 'square' | 'triangle') => {
    return L.divIcon({
      className: "custom-marker-icon",
      html: `<div style="width: 16px; height: 16px; background-color: ${color}; border: 2px solid white; ${type === 'triangle' ? 'clip-path: polygon(50% 0%, 0% 100%, 100% 100%);' : 'border-radius: 2px;'}"></div>`,
      iconSize: [16, 16],
      iconAnchor: [8, 8],
    });
  };

  return (
    <div className="h-full w-full rounded-2xl overflow-hidden">
      <MapContainer
        center={center || [10.3624, 77.9624]}
        zoom={11}
        zoomControl={false}
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {center && <MapRecenter center={center} />}
        
        {route && (
          <Polyline 
            positions={route} 
            pathOptions={{ color: '#3b82f6', weight: 4, opacity: 0.8 }} 
          />
        )}

        {startPos && (
          <Marker position={startPos} icon={createMarkerIcon('#10b981', 'square')} />
        )}

        {endPos && (
          <Marker position={endPos} icon={createMarkerIcon('#10b981', 'triangle')} />
        )}

        {vehicles.map((v) => {
          if (!v.position || typeof v.position[0] !== 'number' || typeof v.position[1] !== 'number' || isNaN(v.position[0]) || isNaN(v.position[1])) return null;
          // More resilient selection check
          const isSelected = center && Math.abs(center[0] - v.position[0]) < 0.0001 && Math.abs(center[1] - v.position[1]) < 0.0001;
          return (
            <Marker 
              key={v.id} 
              position={v.position} 
              icon={createAvatarIcon(v.avatar, !!isSelected)}
            >
              <Popup offset={[0, -10]}>
                <div className="font-sans p-1 text-center">
                  <div className="h-12 w-12 rounded-full overflow-hidden mx-auto mb-2 border border-zinc-100">
                    <img src={v.avatar} className="h-full w-full object-cover" />
                  </div>
                  <p className="font-bold text-zinc-900">{v.name}</p>
                  <p className="text-[10px] uppercase tracking-wider text-emerald-600 font-bold mt-1">
                    {v.status} • 45 km/h
                  </p>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
