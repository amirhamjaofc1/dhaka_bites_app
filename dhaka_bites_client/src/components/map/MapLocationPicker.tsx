"use client";

import L from "leaflet";
import { MapContainer, TileLayer, Marker, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";

function createPickerPin() {
  return L.divIcon({
    className: "dhaka-bites-picker-pin",
    html: `<div style="width:24px;height:24px;border-radius:9999px;background:#ea580c;border:3px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.45);transform:translate(-50%,-50%);cursor:grab;"></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
}

function ClickHandler({ onChange }: { onChange: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      // Clamp within Dhaka bounds (23.5-24.1, 90.1-90.7)
      const lat = Math.min(24.1, Math.max(23.5, Number(e.latlng.lat.toFixed(5))));
      const lng = Math.min(90.7, Math.max(90.1, Number(e.latlng.lng.toFixed(5))));
      onChange(lat, lng);
    },
  });
  return null;
}

interface MapLocationPickerProps {
  latitude: number;
  longitude: number;
  onChange: (lat: number, lng: number) => void;
}

export function MapLocationPicker({
  latitude,
  longitude,
  onChange,
}: MapLocationPickerProps) {
  return (
    <div className="h-72 w-full overflow-hidden rounded-xl border bg-muted/20">
      <MapContainer
        center={[latitude, longitude]}
        zoom={13}
        scrollWheelZoom
        className="h-full w-full z-0"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ClickHandler onChange={onChange} />
        <Marker
          position={[latitude, longitude]}
          draggable
          icon={createPickerPin()}
          eventHandlers={{
            dragend(e) {
              const marker = e.target as L.Marker;
              const pos = marker.getLatLng();
              const lat = Math.min(24.1, Math.max(23.5, Number(pos.lat.toFixed(5))));
              const lng = Math.min(90.7, Math.max(90.1, Number(pos.lng.toFixed(5))));
              onChange(lat, lng);
            },
          }}
        />
      </MapContainer>
    </div>
  );
}

