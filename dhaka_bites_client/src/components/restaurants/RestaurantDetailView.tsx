"use client";

import { useCallback, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowLeft,
  Clock,
  Globe,
  MapPin,
  MessageSquarePlus,
  Phone,
  Star,
  Utensils,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { authClient, type AppSessionUser } from "@/lib/auth-client";
import { fetchRestaurantBySlug, resolveImageUrl } from "@/lib/api";
import { PRICE_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { ReviewCard } from "@/components/reviews/ReviewCard";
import { ReviewForm } from "@/components/reviews/ReviewForm";
import { ReportDialog } from "@/components/reviews/ReportDialog";
import type { RestaurantDetailResponse } from "@/types/restaurant";

const MiniRestaurantMap = dynamic(
  () => import("@/components/map/MiniRestaurantMap").then((mod) => mod.MiniRestaurantMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-56 w-full items-center justify-center rounded-xl border bg-muted/30 text-xs text-muted-foreground">
        Loading map pin...
      </div>
    ),
  }
);

const CATEGORY_LABELS = [
  { key: "foodQuality", label: "Food Quality" },
  { key: "taste", label: "Taste" },
  { key: "portionSize", label: "Portion Size" },
  { key: "service", label: "Service" },
  { key: "cleanliness", label: "Cleanliness" },
  { key: "atmosphere", label: "Atmosphere" },
  { key: "valueForMoney", label: "Value for Money" },
] as const;

export function RestaurantDetailView({
  initialData,
}: {
  initialData: RestaurantDetailResponse;
}) {
  const [data, setData] = useState<RestaurantDetailResponse>(initialData);
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [showWriteForm, setShowWriteForm] = useState(false);

  const { data: session } = authClient.useSession();
  const user = session?.user as AppSessionUser | undefined;

  const { restaurant, ratingDistribution, categoryAverages, reviews, pagination } = data;
  const price = PRICE_LABELS[restaurant.priceRange] || PRICE_LABELS.moderate;

  const reloadDetails = useCallback(
    async (nextSort = sort, nextPage = page) => {
      try {
        const updated = await fetchRestaurantBySlug(restaurant.slug, {
          sort: nextSort,
          page: nextPage,
          limit: 10,
        });
        if (updated) {
          setData(updated);
        }
      } catch {
        // Keep current data on transient error
      }
    },
    [restaurant.slug, sort, page]
  );

  function handleSortChange(nextSort: string) {
    setSort(nextSort);
    setPage(1);
    reloadDetails(nextSort, 1);
  }

  function handlePageChange(nextPage: number) {
    setPage(nextPage);
    reloadDetails(sort, nextPage);
  }

  const totalDistCount = Object.values(ratingDistribution).reduce((a, b) => a + b, 0);

  return (
    <div className="container mx-auto max-w-6xl px-4 py-10 space-y-8">
      <div>
        <Link
          href="/explore"
          className="inline-flex items-center text-sm text-muted-foreground hover:text-orange-600"
        >
          <ArrowLeft className="mr-1.5 h-4 w-4" />
          Back to Explore
        </Link>
      </div>

      {/* Hero Header */}
      <div className="grid gap-6 rounded-2xl border border-orange-200/60 bg-gradient-to-br from-orange-50/80 via-amber-50/30 to-background p-6 shadow-sm lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-4">
          {restaurant.imageUrl && (
            <div className="relative h-56 sm:h-64 w-full overflow-hidden rounded-xl border shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={resolveImageUrl(restaurant.imageUrl)}
                alt={restaurant.name}
                className="h-full w-full object-cover"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent"
              />
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{restaurant.area}</Badge>
            <Badge variant="outline">
              <Utensils className="mr-1 h-3 w-3 text-orange-600" />
              {restaurant.cuisine}
            </Badge>
            <Badge variant="outline">
              {price.symbol} • {price.label}
            </Badge>
            {restaurant.isSampleData && (
              <Badge className="bg-amber-600 text-white">Sample Data</Badge>
            )}
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            {restaurant.name}
          </h1>

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-1.5">
              <Star className="h-5 w-5 fill-amber-500 text-amber-500" />
              <span className="text-xl font-bold">{restaurant.averageRating.toFixed(1)}</span>
              <span className="text-sm text-muted-foreground">
                ({restaurant.reviewCount}{" "}
                {restaurant.reviewCount === 1 ? "review" : "reviews"})
              </span>
            </div>

            {user && (
              <ReportDialog
                targetType="restaurant"
                restaurantId={restaurant._id}
                label="Report Listing"
              />
            )}
          </div>

          <p className="text-base text-muted-foreground leading-relaxed">
            {restaurant.description}
          </p>

          {restaurant.amenities && restaurant.amenities.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {restaurant.amenities.map((amenity) => (
                <Badge
                  key={amenity}
                  variant="outline"
                  className="border-orange-200 bg-orange-50/70 text-orange-800"
                >
                  {amenity}
                </Badge>
              ))}
            </div>
          )}

          <div className="grid gap-2.5 rounded-xl border bg-muted/20 p-4 text-sm sm:grid-cols-2">
            <div className="flex items-start gap-2">
              <MapPin className="h-4 w-4 shrink-0 mt-0.5 text-orange-600" />
              <span>{restaurant.address}</span>
            </div>
            {restaurant.openingHours && (
              <div className="flex items-start gap-2">
                <Clock className="h-4 w-4 shrink-0 mt-0.5 text-orange-600" />
                <span>{restaurant.openingHours}</span>
              </div>
            )}
            {restaurant.phone && (
              <div className="flex items-start gap-2">
                <Phone className="h-4 w-4 shrink-0 mt-0.5 text-orange-600" />
                <span>{restaurant.phone}</span>
              </div>
            )}
            {restaurant.website && (
              <div className="flex items-start gap-2">
                <Globe className="h-4 w-4 shrink-0 mt-0.5 text-orange-600" />
                <span>{restaurant.website}</span>
              </div>
            )}
          </div>
        </div>

        {/* Embedded Mini Leaflet Map */}
        <div className="lg:col-span-4 flex flex-col gap-2">
          <MiniRestaurantMap
            name={restaurant.name}
            latitude={restaurant.latitude}
            longitude={restaurant.longitude}
            className="h-72 lg:flex-1 lg:min-h-[340px]"
          />
          <p className="text-xs text-muted-foreground text-center">
            Coordinates: {restaurant.latitude.toFixed(4)}, {restaurant.longitude.toFixed(4)}
          </p>
        </div>
      </div>

      {/* Rating Distribution + 7-Category Breakdown */}
      <div className="grid gap-6 md:grid-cols-12">
        <Card className="md:col-span-5">
          <CardHeader>
            <CardTitle className="text-lg">Rating Distribution</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {([5, 4, 3, 2, 1] as const).map((star) => {
              const count = ratingDistribution[star] || 0;
              const pct = totalDistCount > 0 ? Math.round((count / totalDistCount) * 100) : 0;
              return (
                <div key={star} className="flex items-center gap-3 text-xs">
                  <span className="w-8 font-medium">{star}★</span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-amber-500 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-10 text-right text-muted-foreground">{count}</span>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card className="md:col-span-7">
          <CardHeader>
            <CardTitle className="text-lg">7-Category Community Averages</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            {CATEGORY_LABELS.map((cat) => {
              const score = categoryAverages[cat.key];
              const pct = Math.min(100, Math.round((score / 5) * 100));
              return (
                <div key={cat.key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium">{cat.label}</span>
                    <span className="font-semibold">
                      {score > 0 ? `${score.toFixed(1)} / 5` : "—"}
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-orange-600 to-amber-500 transition-all duration-700 ease-out"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* Write a Review Section */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-bold tracking-tight">
            Community Reviews ({pagination.totalReviews})
          </h2>

          <div className="flex items-center gap-3">
            <select
              aria-label="Sort reviews"
              value={sort}
              onChange={(e) => handleSortChange(e.target.value)}
              className="h-9 rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="newest">Newest First</option>
              <option value="highest">Highest Rated</option>
              <option value="lowest">Lowest Rated</option>
            </select>

            {user ? (
              <Button
                type="button"
                onClick={() => setShowWriteForm((prev) => !prev)}
                className="bg-orange-600 hover:bg-orange-700 text-white"
              >
                <MessageSquarePlus className="mr-2 h-4 w-4" />
                {showWriteForm ? "Hide Review Form" : "Write a Review"}
              </Button>
            ) : (
              <Link
                href="/login"
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "border-orange-600/40 text-orange-700"
                )}
              >
                Sign in to write a review
              </Link>
            )}
          </div>
        </div>

        {showWriteForm && user && (
          <ReviewForm
            restaurantId={restaurant._id}
            onSuccess={() => {
              setShowWriteForm(false);
              reloadDetails(sort, 1);
            }}
            onCancel={() => setShowWriteForm(false)}
          />
        )}

        {reviews.length === 0 ? (
          <div className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
            No community reviews yet for this restaurant. Be the first to share your experience!
          </div>
        ) : (
          <div className="space-y-4">
            {reviews.map((review) => (
              <ReviewCard
                key={review._id}
                review={review}
                currentUserId={user?.id}
                onUpdated={() => reloadDetails(sort, page)}
              />
            ))}
          </div>
        )}

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => handlePageChange(page - 1)}
            >
              Previous
            </Button>
            <span className="text-xs text-muted-foreground">
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page >= pagination.totalPages}
              onClick={() => handlePageChange(page + 1)}
            >
              Next
            </Button>
          </div>
        )}
      </section>
    </div>
  );
}

