import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { MapExplorer } from "@/components/map/MapExplorer";
import { fetchRestaurants } from "@/lib/api";
import type { Restaurant } from "@/types/restaurant";

export const metadata: Metadata = {
  title: "Dhaka Restaurant Map",
  description:
    "Explore sample Dhaka restaurants on an interactive OpenStreetMap powered by community ratings.",
};

async function MapDataLoader() {
  await connection();

  let initialRestaurants: Restaurant[] = [];
  try {
    const data = await fetchRestaurants();
    initialRestaurants = data.restaurants;
  } catch {
    initialRestaurants = [];
  }

  return <MapExplorer initialRestaurants={initialRestaurants} />;
}

export default function MapPage() {
  return (
    <div className="container mx-auto max-w-7xl px-4 py-10">
      <div className="mb-8 rounded-2xl border border-orange-200/60 bg-gradient-to-r from-orange-50 via-amber-50/50 to-background p-6">
        <h1 className="text-3xl font-extrabold tracking-tight">
          Interactive Dhaka Restaurant Map
        </h1>
        <p className="mt-1 text-muted-foreground">
          Browse neighborhoods across Dhaka using OpenStreetMap. Click any pin for ratings, budget tier, and full reviews.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="flex h-[520px] items-center justify-center rounded-xl border bg-muted/30 text-sm text-muted-foreground">
            Loading Dhaka restaurants...
          </div>
        }
      >
        <MapDataLoader />
      </Suspense>
    </div>
  );
}
