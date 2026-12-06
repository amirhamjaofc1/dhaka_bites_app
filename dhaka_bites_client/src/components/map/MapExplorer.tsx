"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Search,
  RotateCcw,
  Map as MapIcon,
  List,
  Columns2,
  MapPin,
  Star,
  AlertCircle,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { fetchRestaurants } from "@/lib/api";
import { CUISINES, DHAKA_AREAS, PRICE_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { Restaurant } from "@/types/restaurant";

const DhakaMapView = dynamic(
  () => import("./DhakaMapView").then((mod) => mod.DhakaMapView),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[520px] lg:h-[640px] w-full items-center justify-center rounded-xl border bg-muted/40 text-sm text-muted-foreground">
        Loading Dhaka interactive map...
      </div>
    ),
  }
);

type ViewMode = "split" | "map" | "list";

interface MapExplorerProps {
  initialRestaurants: Restaurant[];
}

export function MapExplorer({ initialRestaurants }: MapExplorerProps) {
  const [restaurants, setRestaurants] = useState<Restaurant[]>(initialRestaurants);
  const [viewMode, setViewMode] = useState<ViewMode>("split");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [area, setArea] = useState("all");
  const [cuisine, setCuisine] = useState("all");
  const [priceRange, setPriceRange] = useState("all");
  const [minRating, setMinRating] = useState("all");

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadFiltered = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchRestaurants({
        search,
        area,
        cuisine,
        priceRange,
        minRating,
      });
      setRestaurants(data.restaurants);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not load map markers. Ensure the Express server is running on port 5000."
      );
    } finally {
      setIsLoading(false);
    }
  }, [search, area, cuisine, priceRange, minRating]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadFiltered();
    }, 250);
    return () => clearTimeout(timer);
  }, [loadFiltered]);

  function resetFilters() {
    setSearch("");
    setArea("all");
    setCuisine("all");
    setPriceRange("all");
    setMinRating("all");
    setSelectedId(null);
  }

  const showMap = viewMode === "split" || viewMode === "map";
  const showList = viewMode === "split" || viewMode === "list";

  return (
    <div className="space-y-6">
      {/* Filter & View Mode Toolbar */}
      <div className="glass-panel rounded-2xl p-4 space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search restaurants or neighborhoods on map..."
              className="pl-9"
              aria-label="Search map restaurants"
            />
          </div>

          <div className="flex items-center gap-1.5 rounded-lg border bg-muted/40 p-1">
            <Button
              type="button"
              size="sm"
              variant={viewMode === "split" ? "default" : "ghost"}
              onClick={() => setViewMode("split")}
              className={cn(
                "hidden lg:inline-flex h-8 text-xs",
                viewMode === "split" && "bg-orange-600 hover:bg-orange-700 text-white"
              )}
            >
              <Columns2 className="mr-1.5 h-3.5 w-3.5" />
              Split View
            </Button>
            <Button
              type="button"
              size="sm"
              variant={viewMode === "map" ? "default" : "ghost"}
              onClick={() => setViewMode("map")}
              className={cn(
                "h-8 text-xs",
                viewMode === "map" && "bg-orange-600 hover:bg-orange-700 text-white"
              )}
            >
              <MapIcon className="mr-1.5 h-3.5 w-3.5" />
              Map View
            </Button>
            <Button
              type="button"
              size="sm"
              variant={viewMode === "list" ? "default" : "ghost"}
              onClick={() => setViewMode("list")}
              className={cn(
                "h-8 text-xs",
                viewMode === "list" && "bg-orange-600 hover:bg-orange-700 text-white"
              )}
            >
              <List className="mr-1.5 h-3.5 w-3.5" />
              List View
            </Button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Select value={area} onValueChange={(v) => setArea(v || "all")}>
            <SelectTrigger aria-label="Filter map by area">
              <SelectValue placeholder="All Areas" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Areas in Dhaka</SelectItem>
              {DHAKA_AREAS.map((a) => (
                <SelectItem key={a} value={a}>
                  {a}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={cuisine} onValueChange={(v) => setCuisine(v || "all")}>
            <SelectTrigger aria-label="Filter map by cuisine">
              <SelectValue placeholder="All Cuisines" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Cuisines</SelectItem>
              {CUISINES.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={priceRange} onValueChange={(v) => setPriceRange(v || "all")}>
            <SelectTrigger aria-label="Filter map by price">
              <SelectValue placeholder="Any Price" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Any Price Range</SelectItem>
              <SelectItem value="budget">৳ Budget</SelectItem>
              <SelectItem value="moderate">৳৳ Moderate</SelectItem>
              <SelectItem value="expensive">৳৳৳ Upscale</SelectItem>
            </SelectContent>
          </Select>

          <Select value={minRating} onValueChange={(v) => setMinRating(v || "all")}>
            <SelectTrigger aria-label="Filter map by rating">
              <SelectValue placeholder="Any Rating" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Any Rating</SelectItem>
              <SelectItem value="4.5">4.5★ & up</SelectItem>
              <SelectItem value="4.0">4.0★ & up</SelectItem>
              <SelectItem value="3.5">3.5★ & up</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            {isLoading ? "Updating map..." : `Showing ${restaurants.length} pinned locations in Dhaka`}
          </span>
          <Button variant="ghost" size="sm" onClick={resetFilters} className="h-7 px-2 text-xs">
            <RotateCcw className="mr-1.5 h-3 w-3" />
            Reset Filters
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-center">
          <AlertCircle className="mx-auto h-7 w-7 text-destructive mb-2" />
          <p className="text-sm text-destructive font-medium">{error}</p>
        </div>
      )}

      {/* Main Map + List Content */}
      <div
        className={cn(
          "grid gap-6",
          viewMode === "split" ? "lg:grid-cols-12" : "grid-cols-1"
        )}
      >
        {showList && (
          <div
            className={cn(
              "space-y-3",
              viewMode === "split"
                ? "lg:col-span-5 lg:max-h-[640px] lg:overflow-y-auto lg:pr-1"
                : "grid gap-4 sm:grid-cols-2 lg:grid-cols-3 space-y-0"
            )}
          >
            {restaurants.length === 0 ? (
              <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground col-span-full">
                No restaurants match your current map filters.
              </div>
            ) : (
              restaurants.map((restaurant) => {
                const price = PRICE_LABELS[restaurant.priceRange] || PRICE_LABELS.moderate;
                const isSelected = restaurant._id === selectedId;
                return (
                  <div
                    key={restaurant._id}
                    className={cn(
                      "card-3d-rim rounded-2xl bg-card p-4 transition-all",
                      isSelected && "border-orange-600 ring-2 ring-orange-600/25"
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-medium text-orange-600">
                          {restaurant.cuisine} • {restaurant.area}
                        </p>
                        <h3 className="font-semibold text-base mt-0.5">
                          <Link
                            href={`/restaurants/${restaurant.slug}`}
                            className="hover:text-orange-600 transition-colors"
                          >
                            {restaurant.name}
                          </Link>
                        </h3>
                      </div>
                      {restaurant.isSampleData && (
                        <Badge className="bg-amber-600/90 text-white text-[10px] shrink-0">
                          Sample Data
                        </Badge>
                      )}
                    </div>

                    <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                        <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                        {restaurant.averageRating.toFixed(1)}
                      </span>
                      <span>
                        ({restaurant.reviewCount}{" "}
                        {restaurant.reviewCount === 1 ? "review" : "reviews"})
                      </span>
                      <Badge variant="outline" className="text-[11px]">
                        {price.symbol} • {price.label}
                      </Badge>
                    </div>

                    <p className="mt-2 flex items-start gap-1.5 text-xs text-muted-foreground">
                      <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-orange-600" />
                      <span>{restaurant.address}</span>
                    </p>

                    <div className="mt-3 flex items-center gap-2">
                      {showMap && (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setSelectedId(restaurant._id)}
                          className="btn-3d-outline h-10 rounded-xl px-4 text-xs font-medium"
                        >
                          Focus Pin
                        </Button>
                      )}
                      <Link
                        href={`/restaurants/${restaurant.slug}`}
                        className={cn(
                          buttonVariants({ size: "default" }),
                          "btn-3d btn-sheen h-10 flex-1 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold"
                        )}
                      >
                        View Details
                      </Link>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {showMap && (
          <div className={cn(viewMode === "split" ? "lg:col-span-7" : "w-full")}>
            <DhakaMapView
              restaurants={restaurants}
              selectedId={selectedId}
              onSelect={(r) => setSelectedId(r._id)}
            />
          </div>
        )}
      </div>
    </div>
  );
}

