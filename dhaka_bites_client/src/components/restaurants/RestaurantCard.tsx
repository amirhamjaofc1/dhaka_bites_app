"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Heart, MapPin, Star, Utensils } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { TiltCard3D } from "@/components/ui/TiltCard3D";
import { CuisineEmblem } from "./CuisineEmblem";
import { authClient } from "@/lib/auth-client";
import { API_BASE_URL, resolveImageUrl } from "@/lib/api";
import { PRICE_LABELS } from "@/lib/constants";
import type { Restaurant } from "@/types/restaurant";
import { cn } from "@/lib/utils";

interface RestaurantCardProps {
  restaurant: Restaurant;
  initialSaved?: boolean;
  onToggleSaved?: (restaurantId: string, saved: boolean) => void;
}

export function RestaurantCard({
  restaurant,
  initialSaved = false,
  onToggleSaved,
}: RestaurantCardProps) {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const price = PRICE_LABELS[restaurant.priceRange] || PRICE_LABELS.moderate;

  const [imgError, setImgError] = useState(false);
  const [saved, setSaved] = useState(initialSaved);
  const [isTogglingSave, setIsTogglingSave] = useState(false);

  const resolvedPhoto = resolveImageUrl(restaurant.imageUrl);
  const showPhoto = Boolean(resolvedPhoto && !imgError);
  const detailHref = `/restaurants/${restaurant.slug}`;

  async function handleSaveClick(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();

    if (!session?.user) {
      router.push("/login");
      return;
    }

    if (isTogglingSave) return;
    setIsTogglingSave(true);

    try {
      const res = await fetch(`${API_BASE_URL}/api/users/me/saved/${restaurant._id}`, {
        method: "POST",
        credentials: "include",
      });
      if (res.ok) {
        const data = (await res.json()) as { saved: boolean };
        setSaved(data.saved);
        onToggleSaved?.(restaurant._id, data.saved);
      }
    } finally {
      setIsTogglingSave(false);
    }
  }

  return (
    <TiltCard3D maxTilt={6} className="h-full">
      <Card className="preserve-3d card-3d-rim flex h-full flex-col justify-between overflow-hidden rounded-2xl bg-card/95">
        <div className="preserve-3d">
          {/* Photo Banner Wrapper */}
          <div className="preserve-3d relative h-48 overflow-hidden border-b bg-gradient-to-br from-orange-500/20 via-amber-400/15 to-rose-500/10">
            <Link
              href={detailHref}
              className="relative flex h-full w-full items-end justify-between p-4 focus:outline-none focus:ring-2 focus:ring-orange-600"
            >
              {showPhoto ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resolvedPhoto}
                    alt={restaurant.name}
                    loading="lazy"
                    onError={() => setImgError(true)}
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/10"
                  />
                </>
              ) : (
                <>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-25"
                    style={{
                      backgroundImage:
                        "radial-gradient(circle at 1px 1px, rgba(234, 88, 12, 0.45) 1px, transparent 0)",
                      backgroundSize: "16px 16px",
                    }}
                  />
                  <div className="pointer-events-none absolute right-4 top-3 text-orange-700/35 transition-transform duration-300 group-hover:scale-110">
                    <CuisineEmblem cuisine={restaurant.cuisine} />
                  </div>
                </>
              )}

              {/* Bottom-Left Floating Area & Price Glass Pills */}
              <div className="pointer-events-none relative z-10 flex flex-wrap items-center gap-2 pb-2 transition-transform duration-300 group-hover:[transform:translateZ(16px)]">
                <Badge
                  variant="secondary"
                  className="bg-background/95 text-foreground shadow-md backdrop-blur"
                >
                  {restaurant.area}
                </Badge>
                <Badge
                  variant="outline"
                  className="border-white/30 bg-background/95 text-foreground shadow-md backdrop-blur"
                >
                  {price.symbol} • {price.label}
                </Badge>
              </div>
            </Link>

            {/* Top-Left Bookmark Heart Button (Flat Hit-Target) */}
            <button
              type="button"
              data-flat-hit="true"
              onClick={handleSaveClick}
              disabled={isTogglingSave}
              aria-label={saved ? "Remove from saved wishlist" : "Save to wishlist"}
              className="absolute left-3.5 top-3.5 z-30 pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full border border-white/30 bg-stone-950/75 text-white shadow-md backdrop-blur-md transition-transform hover:scale-110 active:scale-95"
            >
              <Heart
                className={cn(
                  "h-4 w-4 transition-colors",
                  saved ? "fill-rose-500 text-rose-500" : "text-white"
                )}
              />
            </button>

            {/* Top-Right Floating 3D Rating Medallion */}
            <div className="pointer-events-none absolute right-3.5 top-3.5 z-10 flex items-center gap-1 rounded-full border border-amber-400/40 bg-stone-950/80 px-2.5 py-1 text-xs font-bold text-amber-300 shadow-lg backdrop-blur-md transition-transform duration-300 group-hover:[transform:translateZ(20px)]">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              <span>{restaurant.averageRating.toFixed(1)}</span>
              <span className="text-[10px] font-normal text-stone-300">
                ({restaurant.reviewCount})
              </span>
            </div>
          </div>

          {/* Overlapping 3D Cuisine Bridge Pill */}
          <div className="pointer-events-none relative z-20 -mt-4 px-5 transition-transform duration-300 group-hover:[transform:translateZ(18px)]">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-200/80 bg-background px-3 py-1 text-xs font-semibold text-orange-700 shadow-md">
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-orange-100 text-orange-600">
                <Utensils className="h-2.5 w-2.5" />
              </span>
              {restaurant.cuisine}
            </span>
          </div>

          <CardHeader className="relative z-20 px-5 pt-3 pb-1.5">
            <CardTitle className="line-clamp-1 text-lg font-bold tracking-tight">
              <Link
                href={detailHref}
                className="inline-block transition-colors hover:text-orange-600"
              >
                {restaurant.name}
              </Link>
            </CardTitle>
          </CardHeader>

          <CardContent className="space-y-3 px-5 pb-3">
            <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
              {restaurant.description}
            </p>

            {restaurant.amenities && restaurant.amenities.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {restaurant.amenities.slice(0, 3).map((amenity) => (
                  <span
                    key={amenity}
                    className="rounded-md bg-orange-50 px-2 py-0.5 text-[10px] font-medium text-orange-800 border border-orange-200/60"
                  >
                    {amenity}
                  </span>
                ))}
              </div>
            )}

            <div className="flex items-start gap-1.5 text-xs text-muted-foreground">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-orange-600" />
              <span className="line-clamp-1">{restaurant.address}</span>
            </div>
          </CardContent>
        </div>

        {/* Flat, High-Z-Index Interactive Layer for Zero Hitbox Distortion */}
        <CardFooter
          data-flat-hit="true"
          className="relative z-30 pointer-events-auto px-5 pb-5 pt-2 [transform:translateZ(0)]"
        >
          <Link
            href={detailHref}
            className={cn(
              buttonVariants({ size: "lg" }),
              "btn-3d btn-sheen min-h-11 w-full rounded-xl bg-gradient-to-r from-orange-600 to-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:from-orange-700 hover:to-orange-600"
            )}
          >
            <span>View Details & Reviews</span>
            <ArrowRight className="ml-1.5 h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
          </Link>
        </CardFooter>
      </Card>
    </TiltCard3D>
  );
}
