"use client";

import { useEffect, useState, useCallback } from "react";
import { Search, RotateCcw, AlertCircle, UtensilsCrossed } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RestaurantCard } from "./RestaurantCard";
import { RestaurantCardSkeletonGrid } from "./RestaurantCardSkeleton";
import { fetchRestaurants } from "@/lib/api";
import type { Restaurant } from "@/types/restaurant";

const DHAKA_AREAS = [
  "Dhanmondi",
  "Gulshan",
  "Banani",
  "Uttara",
  "Old Dhaka",
  "Mirpur",
  "Mohammadpur",
  "Bashundhara",
  "Bailey Road",
  "Khilgaon",
];

const CUISINES = [
  "Biryani & Mughlai",
  "Traditional Bengali",
  "Continental & Grill",
  "Burgers & Fast Casual",
  "Street Food & Snacks",
  "Kabab & BBQ",
  "Pan-Asian",
  "Cafe & Bakery",
  "Pizza & Italian",
];

interface ExploreBrowserProps {
  initialRestaurants: Restaurant[];
  initialSearch?: string;
  initialCuisine?: string;
}

export function ExploreBrowser({
  initialRestaurants,
  initialSearch = "",
  initialCuisine = "all",
}: ExploreBrowserProps) {
  const [restaurants, setRestaurants] = useState<Restaurant[]>(initialRestaurants);
  const [search, setSearch] = useState(initialSearch);
  const [area, setArea] = useState("all");
  const [cuisine, setCuisine] = useState(initialCuisine);
  const [priceRange, setPriceRange] = useState("all");
  const [minRating, setMinRating] = useState("all");
  const [sort, setSort] = useState("highest_rated");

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
        sort,
      });
      setRestaurants(data.restaurants);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not load restaurants. Make sure the Express server is running on port 5000."
      );
    } finally {
      setIsLoading(false);
    }
  }, [search, area, cuisine, priceRange, minRating, sort]);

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
    setSort("highest_rated");
  }

  return (
    <div className="space-y-6">
      {/* Filter & Search Bar */}
      <div className="glass-panel rounded-2xl p-4 space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search restaurants by name, neighborhood (e.g., Dhanmondi), or dish..."
            className="pl-9"
            aria-label="Search restaurants"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {/* Area Filter */}
          <Select value={area} onValueChange={(v) => setArea(v || "all")}>
            <SelectTrigger aria-label="Filter by area">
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

          {/* Cuisine Filter */}
          <Select value={cuisine} onValueChange={(v) => setCuisine(v || "all")}>
            <SelectTrigger aria-label="Filter by cuisine">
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

          {/* Price Range Filter */}
          <Select value={priceRange} onValueChange={(v) => setPriceRange(v || "all")}>
            <SelectTrigger aria-label="Filter by price range">
              <SelectValue placeholder="Any Price" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Any Price Range</SelectItem>
              <SelectItem value="budget">৳ Budget</SelectItem>
              <SelectItem value="moderate">৳৳ Moderate</SelectItem>
              <SelectItem value="expensive">৳৳৳ Upscale</SelectItem>
            </SelectContent>
          </Select>

          {/* Minimum Rating Filter */}
          <Select value={minRating} onValueChange={(v) => setMinRating(v || "all")}>
            <SelectTrigger aria-label="Filter by minimum rating">
              <SelectValue placeholder="Any Rating" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Any Rating</SelectItem>
              <SelectItem value="4.5">4.5★ & up</SelectItem>
              <SelectItem value="4.0">4.0★ & up</SelectItem>
              <SelectItem value="3.5">3.5★ & up</SelectItem>
            </SelectContent>
          </Select>

          {/* Sort Dropdown */}
          <Select value={sort} onValueChange={(v) => setSort(v || "highest_rated")}>
            <SelectTrigger aria-label="Sort restaurants">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="highest_rated">Highest Rated</SelectItem>
              <SelectItem value="most_reviewed">Most Reviewed</SelectItem>
              <SelectItem value="newest">Newest Added</SelectItem>
              <SelectItem value="name">Name (A–Z)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center justify-between text-xs text-muted-foreground pt-1">
          <span>
            Showing <strong>{restaurants.length}</strong>{" "}
            {restaurants.length === 1 ? "restaurant" : "restaurants"}
          </span>
          <Button variant="ghost" size="sm" onClick={resetFilters} className="h-7 px-2 text-xs">
            <RotateCcw className="mr-1.5 h-3 w-3" />
            Reset Filters
          </Button>
        </div>
      </div>

      {/* Results / Loading / Error / Empty States */}
      {isLoading ? (
        <RestaurantCardSkeletonGrid count={6} />
      ) : error ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-8 text-center">
          <AlertCircle className="mx-auto h-8 w-8 text-destructive mb-2" />
          <h3 className="font-semibold text-destructive">Unable to fetch restaurants</h3>
          <p className="mt-1 text-sm text-muted-foreground">{error}</p>
          <Button onClick={loadFiltered} variant="outline" size="sm" className="mt-4">
            Try Again
          </Button>
        </div>
      ) : restaurants.length === 0 ? (
        <div className="rounded-xl border border-dashed p-12 text-center">
          <UtensilsCrossed className="mx-auto h-8 w-8 text-muted-foreground mb-2" />
          <h3 className="font-semibold">No matching restaurants found</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Try clearing your search term or selecting a different area or price range.
          </p>
          <Button onClick={resetFilters} variant="outline" size="sm" className="mt-4">
            Clear All Filters
          </Button>
        </div>
      ) : (
        <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {restaurants.map((restaurant) => (
            <RestaurantCard key={restaurant._id} restaurant={restaurant} />
          ))}
        </div>
      )}
    </div>
  );
}