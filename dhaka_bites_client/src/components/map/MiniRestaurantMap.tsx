"use client";

import L from "leaflet";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { cn } from "@/lib/utils";

function createSinglePin() {
  return L.divIcon({
    className: "dhaka-bites-mini-pin",
    html: `<div style="width:18px;height:18px;border-radius:9999px;background:#ea580c;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.4);transform:translate(-50%,-50%);"></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

interface MiniRestaurantMapProps {
  name: string;
  latitude: number;
  longitude: number;
  className?: string;
}

export function MiniRestaurantMap({
  name,
  latitude,
  longitude,
  className,
}: MiniRestaurantMapProps) {
  return (
    <div className={cn("h-64 w-full overflow-hidden rounded-xl border bg-muted/20", className)}>
      <MapContainer
        center={[latitude, longitude]}
        zoom={15}
        scrollWheelZoom={false}
        className="h-full w-full z-0"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Marker position={[latitude, longitude]} icon={createSinglePin()}>
          <Popup>{name}</Popup>
        </Marker>
      </MapContainer>
    </div>
  );
}

