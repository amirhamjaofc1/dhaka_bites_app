import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { ExploreBrowser } from "@/components/restaurants/ExploreBrowser";
import { RestaurantCardSkeletonGrid } from "@/components/restaurants/RestaurantCardSkeleton";
import { fetchRestaurants } from "@/lib/api";
import type { Restaurant } from "@/types/restaurant";

export const metadata: Metadata = {
  title: "Explore Restaurants in Dhaka",
  description:
    "Search, filter, and compare community-reviewed restaurants across Dhaka neighborhoods.",
};

interface ExplorePageProps {
  searchParams: Promise<{ search?: string; cuisine?: string }>;
}

async function ExploreResults({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; cuisine?: string }>;
}) {
  await connection();
  const params = await searchParams;
  const initialSearch = params.search || "";
  const initialCuisine = params.cuisine || "all";

  let initialRestaurants: Restaurant[] = [];
  try {
    const data = await fetchRestaurants({
      search: initialSearch,
      cuisine: initialCuisine,
    });
    initialRestaurants = data.restaurants;
  } catch {
    initialRestaurants = [];
  }

  return (
    <ExploreBrowser
      initialRestaurants={initialRestaurants}
      initialSearch={initialSearch}
      initialCuisine={initialCuisine}
    />
  );
}

export default function ExplorePage({ searchParams }: ExplorePageProps) {
  return (
    <div className="container mx-auto max-w-7xl px-4 py-10">
      <div className="mb-8 rounded-2xl border border-orange-200/60 bg-gradient-to-r from-orange-50 via-amber-50/50 to-background p-6">
        <h1 className="text-3xl font-extrabold tracking-tight">
          Explore Dhaka Restaurants
        </h1>
        <p className="mt-1 text-muted-foreground">
          Filter Dhaka dining spots by neighborhood, cuisine, budget, and community star rating.
        </p>
      </div>

      <Suspense fallback={<RestaurantCardSkeletonGrid count={6} />}>
        <ExploreResults searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
