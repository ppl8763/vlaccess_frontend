import { MapContainer, TileLayer, Marker, useMapEvents } from "react-leaflet";
import { useState } from "react";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

// Fix for default Leaflet icon issues in React
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

let DefaultIcon = L.icon({
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});
L.Marker.prototype.options.icon = DefaultIcon;

function LocationMarker({ onSelect }) {
  const [position, setPosition] = useState(null);

  useMapEvents({
    click(e) {
      const { lat, lng } = e.latlng;
      setPosition(e.latlng);
      onSelect(lat, lng);
    },
  });

  return position ? <Marker position={position} /> : null;
}

export default function LocationPicker({ onSelect }) {
  return (
    <div className="flex flex-col h-[500px] w-full overflow-hidden rounded-xl border border-slate-200 shadow-lg bg-white">
      {/* Header Info Bar */}
      <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 flex justify-between items-center">
        <div>
          <h3 className="text-sm font-semibold text-slate-800">Select Location</h3>
          <p className="text-xs text-slate-500">Click on the map to drop a pin</p>
        </div>
        <div className="flex gap-2">
           <span className="inline-flex items-center rounded-md bg-blue-50 px-2 py-1 m-3 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-700/10">
            OpenStreetMap
          </span>
        </div>
      </div>

      {/* Map Container */}
      <div className="relative flex-grow">
        <MapContainer
          center={[20.3008649, 85.7380524]}
          zoom={10}
          scrollWheelZoom={true}
          className="h-full w-full z-10"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <LocationMarker onSelect={onSelect} />
        </MapContainer>
        
        {/* Subtle Overlay Shadow */}
        <div className="absolute inset-0 pointer-events-none shadow-[inset_0_2px_4px_rgba(0,0,0,0.05)] z-20"></div>
      </div>
      
      {/* Footer / Status */}
      <div className="bg-white px-4 py-2 border-t border-slate-100 text-[10px] text-slate-400 text-right uppercase tracking-widest">
        Bhubaneswar, India Hub
      </div>
    </div>
  );
}