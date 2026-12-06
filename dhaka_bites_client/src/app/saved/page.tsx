"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { RestaurantCard } from "@/components/restaurants/RestaurantCard";
import { authClient, type AppSessionUser } from "@/lib/auth-client";
import { API_BASE_URL } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { Restaurant } from "@/types/restaurant";

export default function SavedWishlistPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const user = session?.user as AppSessionUser | undefined;

  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!isPending && !user) {
      router.replace("/login?redirect=/saved");
      return;
    }
    if (!user) return;

    let cancelled = false;
    fetch(`${API_BASE_URL}/api/users/me/saved`, { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data) {
          setRestaurants(data.restaurants || []);
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isPending, user, router]);

  if (isPending || !user) {
    return (
      <div className="container mx-auto max-w-6xl px-4 py-12 text-sm text-muted-foreground">
        Loading your saved wishlist...
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-6xl px-4 py-10 space-y-6">
      <div className="rounded-2xl border border-orange-200/60 bg-gradient-to-r from-orange-50 via-amber-50/50 to-background p-6">
        <h1 className="flex items-center gap-2 text-3xl font-extrabold tracking-tight">
          <Heart className="h-7 w-7 fill-rose-500 text-rose-500" />
          Saved Dhaka Wishlist
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Your bookmarked restaurants across Dhaka for quick access.
        </p>
      </div>

      {isLoading ? (
        <div className="rounded-xl border p-8 text-center text-sm text-muted-foreground">
          Loading saved spots...
        </div>
      ) : restaurants.length === 0 ? (
        <div className="rounded-xl border border-dashed p-12 text-center space-y-3">
          <Heart className="mx-auto h-8 w-8 text-muted-foreground" />
          <h3 className="font-semibold">No saved restaurants yet</h3>
          <p className="text-sm text-muted-foreground">
            Tap the heart icon on any restaurant card to save it to your wishlist.
          </p>
          <Link
            href="/explore"
            className={cn(
              buttonVariants({ size: "sm" }),
              "bg-orange-600 hover:bg-orange-700 text-white"
            )}
          >
            Explore Dhaka Restaurants
          </Link>
        </div>
      ) : (
        <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {restaurants.map((restaurant) => (
            <RestaurantCard
              key={restaurant._id}
              restaurant={restaurant}
              initialSaved
              onToggleSaved={(id, saved) => {
                if (!saved) {
                  setRestaurants((prev) => prev.filter((r) => r._id !== id));
                }
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

