"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import L from "leaflet";
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { Star, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { PRICE_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { Restaurant } from "@/types/restaurant";

const DHAKA_CENTER: [number, number] = [23.7808, 90.4074];
const DEFAULT_ZOOM = 12;

function createPinIcon(rating: number, isSelected: boolean) {
  const bg = isSelected ? "#c2410c" : "#ea580c";
  const ring = isSelected ? "0 0 0 4px rgba(234,88,12,0.3)" : "0 2px 6px rgba(0,0,0,0.35)";
  return L.divIcon({
    className: "dhaka-bites-pin",
    html: `<div style="display:flex;align-items:center;justify-content:center;gap:2px;background:${bg};color:#fff;font-weight:700;font-size:11px;padding:3px 7px;border-radius:9999px;border:2px solid #fff;box-shadow:${ring};white-space:nowrap;transform:translate(-50%,-50%);">${rating.toFixed(1)}★</div>`,
    iconSize: [44, 24],
    iconAnchor: [22, 12],
    popupAnchor: [0, -14],
  });
}

function createClusterIcon(count: number) {
  return L.divIcon({
    className: "dhaka-bites-cluster",
    html: `<div style="display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:9999px;background:#1c1917;color:#fff;font-weight:700;font-size:13px;border:3px solid #ea580c;box-shadow:0 3px 8px rgba(0,0,0,0.35);transform:translate(-50%,-50%);">${count}</div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });
}

interface MapFocusControllerProps {
  selectedRestaurant: Restaurant | null;
  onZoomChange: (zoom: number) => void;
}

function MapFocusController({ selectedRestaurant, onZoomChange }: MapFocusControllerProps) {
  const map = useMap();

  useMapEvents({
    zoomend: () => {
      onZoomChange(map.getZoom());
    },
  });

  useEffect(() => {
    if (selectedRestaurant) {
      map.flyTo([selectedRestaurant.latitude, selectedRestaurant.longitude], 15, {
        duration: 0.6,
      });
    }
  }, [selectedRestaurant, map]);

  return null;
}

interface ClusterBucket {
  key: string;
  lat: number;
  lng: number;
  items: Restaurant[];
}

function ClusterMarker({ bucket }: { bucket: ClusterBucket }) {
  const map = useMap();
  const icon = useMemo(() => createClusterIcon(bucket.items.length), [bucket.items.length]);

  return (
    <Marker
      position={[bucket.lat, bucket.lng]}
      icon={icon}
      eventHandlers={{
        click: () => {
          map.flyTo([bucket.lat, bucket.lng], Math.min(map.getZoom() + 2, 15), {
            duration: 0.5,
          });
        },
      }}
    />
  );
}

export interface DhakaMapViewProps {
  restaurants: Restaurant[];
  selectedId?: string | null;
  onSelect?: (restaurant: Restaurant) => void;
  heightClass?: string;
}

export function DhakaMapView({
  restaurants,
  selectedId = null,
  onSelect,
  heightClass = "h-[520px] lg:h-[640px]",
}: DhakaMapViewProps) {
  const [zoom, setZoom] = useState(DEFAULT_ZOOM);

  const selectedRestaurant = useMemo(
    () => restaurants.find((r) => r._id === selectedId) ?? null,
    [restaurants, selectedId]
  );

  // Simple zoom-based grid grouping when zoomed out below 12
  const { clusters, singles } = useMemo(() => {
    if (zoom >= 12 || restaurants.length <= 1) {
      return { clusters: [] as ClusterBucket[], singles: restaurants };
    }

    const cellSize = zoom <= 10 ? 0.05 : 0.02;
    const buckets = new Map<string, ClusterBucket>();

    for (const r of restaurants) {
      const gx = Math.floor(r.latitude / cellSize);
      const gy = Math.floor(r.longitude / cellSize);
      const key = `${gx}:${gy}`;
      const existing = buckets.get(key);
      if (existing) {
        existing.items.push(r);
        const n = existing.items.length;
        existing.lat = (existing.lat * (n - 1) + r.latitude) / n;
        existing.lng = (existing.lng * (n - 1) + r.longitude) / n;
      } else {
        buckets.set(key, {
          key,
          lat: r.latitude,
          lng: r.longitude,
          items: [r],
        });
      }
    }

    const nextClusters: ClusterBucket[] = [];
    const nextSingles: Restaurant[] = [];
    for (const bucket of buckets.values()) {
      if (bucket.items.length > 1) {
        nextClusters.push(bucket);
      } else if (bucket.items[0]) {
        nextSingles.push(bucket.items[0]);
      }
    }

    return { clusters: nextClusters, singles: nextSingles };
  }, [restaurants, zoom]);

  return (
    <div className={cn("w-full overflow-hidden rounded-xl border bg-muted/30", heightClass)}>
      <MapContainer
        center={DHAKA_CENTER}
        zoom={DEFAULT_ZOOM}
        scrollWheelZoom
        className="h-full w-full z-0"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapFocusController
          selectedRestaurant={selectedRestaurant}
          onZoomChange={setZoom}
        />

        {clusters.map((bucket) => (
          <ClusterMarker key={bucket.key} bucket={bucket} />
        ))}

        {singles.map((restaurant) => {
          const price = PRICE_LABELS[restaurant.priceRange] || PRICE_LABELS.moderate;
          const isSelected = restaurant._id === selectedId;
          return (
            <Marker
              key={restaurant._id}
              position={[restaurant.latitude, restaurant.longitude]}
              icon={createPinIcon(restaurant.averageRating, isSelected)}
              eventHandlers={{
                click: () => onSelect?.(restaurant),
              }}
            >
              <Popup minWidth={230} maxWidth={280}>
                <div className="space-y-2 py-1 font-sans">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-sm leading-snug text-stone-900">
                      {restaurant.name}
                    </h3>
                    {restaurant.isSampleData && (
                      <Badge className="bg-amber-600 text-white text-[10px] shrink-0">
                        Sample
                      </Badge>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-stone-700">
                    <span className="inline-flex items-center gap-1 font-medium text-amber-600">
                      <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                      {restaurant.averageRating.toFixed(1)}
                    </span>
                    <span className="text-stone-500">
                      ({restaurant.reviewCount}{" "}
                      {restaurant.reviewCount === 1 ? "review" : "reviews"})
                    </span>
                    <span className="font-medium text-stone-800">{price.symbol}</span>
                  </div>

                  <p className="flex items-start gap-1 text-xs text-stone-600">
                    <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-orange-600" />
                    <span>{restaurant.address}</span>
                  </p>

                  <Link
                    href={`/restaurants/${restaurant.slug}`}
                    className={cn(
                      buttonVariants({ size: "sm" }),
                      "w-full bg-orange-600 hover:bg-orange-700 text-white h-8 text-xs"
                    )}
                  >
                    View Restaurant
                  </Link>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}

