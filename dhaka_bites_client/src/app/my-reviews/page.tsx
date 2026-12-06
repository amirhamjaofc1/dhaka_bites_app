"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ExternalLink, MessageSquareText } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { ReviewCard } from "@/components/reviews/ReviewCard";
import { authClient, type AppSessionUser } from "@/lib/auth-client";
import { API_BASE_URL } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { Review } from "@/types/restaurant";

export default function MyReviewsPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const user = session?.user as AppSessionUser | undefined;

  const [reviews, setReviews] = useState<Review[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadMyReviews = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/users/me/reviews`, {
        credentials: "include",
      });
      if (res.ok) {
        const data = await res.json();
        setReviews(data.reviews || []);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isPending && !user) {
      router.replace("/login");
      return;
    }
    if (!user) return;

    let cancelled = false;
    fetch(`${API_BASE_URL}/api/users/me/reviews`, { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data) {
          setReviews(data.reviews || []);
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
      <div className="container mx-auto max-w-4xl px-4 py-12 text-sm text-muted-foreground">
        Loading your reviews...
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-4xl px-4 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">My Reviews</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage the restaurant reviews you have contributed to Dhaka Bites.
          </p>
        </div>
        <Link
          href="/explore"
          className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
        >
          Explore More Restaurants
        </Link>
      </div>

      {isLoading ? (
        <div className="rounded-xl border p-8 text-center text-sm text-muted-foreground">
          Loading your review history...
        </div>
      ) : reviews.length === 0 ? (
        <div className="rounded-xl border border-dashed p-12 text-center space-y-3">
          <MessageSquareText className="mx-auto h-8 w-8 text-muted-foreground" />
          <h3 className="font-semibold">You haven&apos;t written any reviews yet</h3>
          <p className="text-sm text-muted-foreground">
            Pick a Dhaka restaurant from Explore or the Map to share your first review.
          </p>
          <Link
            href="/explore"
            className={cn(
              buttonVariants({ size: "sm" }),
              "bg-orange-600 hover:bg-orange-700 text-white"
            )}
          >
            Browse Restaurants
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {reviews.map((review) => {
            const rest =
              typeof review.restaurantId === "object" && review.restaurantId !== null
                ? review.restaurantId
                : null;
            return (
              <div key={review._id} className="space-y-2">
                {rest && (
                  <div className="flex items-center justify-between px-1">
                    <Link
                      href={`/restaurants/${rest.slug}`}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-orange-600 hover:underline"
                    >
                      {rest.name}
                      {rest.area ? ` (${rest.area})` : ""}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                )}
                <ReviewCard
                  review={review}
                  currentUserId={user.id}
                  onUpdated={loadMyReviews}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
