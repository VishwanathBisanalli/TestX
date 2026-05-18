// src/components/PlanTrip/TripMap.jsx
import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default marker icons in Leaflet with React
const createCustomIcon = (color) => new L.DivIcon({
  html: `<div style="background-color: ${color}; width: 12px; height: 12px; border: 2px solid white; border-radius: 50%; box-shadow: 0 0 10px rgba(0,0,0,0.5);"></div>`,
  className: 'custom-leaflet-icon',
  iconSize: [12, 12],
  iconAnchor: [6, 6],
});

const startIcon = createCustomIcon('#f97316'); // orange
const endIcon = createCustomIcon('#ef4444');   // red

// Component to auto-zoom/center map on coordinates
function ChangeView({ coords }) {
  const map = useMap();
  useEffect(() => {
    if (coords && coords.length >= 2) {
      const bounds = L.latLngBounds(coords);
      map.fitBounds(bounds, { padding: [50, 50], animate: true });
    }
  }, [coords, map]);
  return null;
}

const TripMap = ({ fromCoords, toCoords, routeGeometry }) => {
  if (!fromCoords || !toCoords) return null;

  const markerPositions = [fromCoords, toCoords];
  const pathPositions = routeGeometry && routeGeometry.length > 0 ? routeGeometry : markerPositions;

  return (
    <div className="h-[300px] w-full rounded-2xl overflow-hidden border border-white/10 shadow-inner relative z-0 group">
      <div className="absolute top-4 right-4 z-[1000] bg-black/60 backdrop-blur-md px-3 py-1 rounded-full border border-white/10 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
        <span className="text-[10px] font-black uppercase text-gray-400 tracking-widest">Real Road Path Loaded</span>
      </div>
      
      <MapContainer 
        center={fromCoords} 
        zoom={6} 
        scrollWheelZoom={false}
        zoomControl={false}
        style={{ height: '100%', width: '100%', background: '#111' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        />
        
        {/* Real road path or straight fallback */}
        <Polyline 
          positions={pathPositions} 
          color="#f97316" 
          weight={4} 
          opacity={0.8} 
          dashArray={routeGeometry ? "" : "10, 10"}
          lineJoin="round"
          lineCap="round"
        />

        <Marker position={fromCoords} icon={startIcon}>
          <Popup>Starting Point</Popup>
        </Marker>
        <Marker position={toCoords} icon={endIcon}>
          <Popup>Destination</Popup>
        </Marker>
        
        <ChangeView coords={pathPositions} />
      </MapContainer>
    </div>
  );
};

export default TripMap;
