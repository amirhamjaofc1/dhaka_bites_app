"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Star, ThumbsUp, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { API_BASE_URL } from "@/lib/api";
import { cn } from "@/lib/utils";
import { ReviewForm } from "./ReviewForm";
import { ReportDialog } from "./ReportDialog";
import type { Review } from "@/types/restaurant";

interface ReviewCardProps {
  review: Review;
  currentUserId?: string;
  onUpdated: () => void;
}

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");
}

export function ReviewCard({ review, currentUserId, onUpdated }: ReviewCardProps) {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const initialHelpfulIds = review.helpfulUserIds || [];
  const [helpfulCount, setHelpfulCount] = useState(initialHelpfulIds.length);
  const [isHelpful, setIsHelpful] = useState(
    Boolean(currentUserId && initialHelpfulIds.includes(currentUserId))
  );
  const [isVoting, setIsVoting] = useState(false);

  const isAuthor = Boolean(currentUserId && currentUserId === review.userId);
  const restaurantId =
    typeof review.restaurantId === "string" ? review.restaurantId : review.restaurantId._id;

  async function handleToggleHelpful() {
    if (!currentUserId) {
      router.push("/login");
      return;
    }
    if (isVoting) return;
    setIsVoting(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/reviews/${review._id}/helpful`, {
        method: "POST",
        credentials: "include",
      });
      if (res.ok) {
        const data = (await res.json()) as { helpfulCount: number; isHelpful: boolean };
        setHelpfulCount(data.helpfulCount);
        setIsHelpful(data.isHelpful);
      }
    } finally {
      setIsVoting(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm("Delete your review? This cannot be undone.")) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/reviews/${review._id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (res.ok) {
        onUpdated();
      }
    } finally {
      setIsDeleting(false);
    }
  }

  if (isEditing) {
    return (
      <ReviewForm
        restaurantId={restaurantId}
        existingReview={review}
        onSuccess={() => {
          setIsEditing(false);
          onUpdated();
        }}
        onCancel={() => setIsEditing(false)}
      />
    );
  }

  return (
    <article className="card-3d-rim rounded-2xl bg-card p-5 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 font-bold text-sm text-white shadow-md">
            {getInitials(review.userName)}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-sm">{review.userName}</span>
              <Badge variant="outline" className="text-[10px]">
                {review.demoVisitStatus === "demo_self_reported"
                  ? "Demo: Self-Reported Visit (Unverified)"
                  : "Demo Visit Status: Unverified"}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              {new Date(review.createdAt).toLocaleDateString("en-GB", {
                year: "numeric",
                month: "short",
                day: "numeric",
              })}
              {review.pricePaidBdt !== undefined && ` • Spent ~৳${review.pricePaidBdt}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 border border-amber-200">
          <Star className="h-4 w-4 fill-amber-500 text-amber-500" />
          <span className="font-bold text-sm text-amber-900">
            {review.overallRating.toFixed(1)}
          </span>
        </div>
      </div>

      <p className="text-sm leading-relaxed text-foreground whitespace-pre-line">{review.body}</p>

      {/* 7-Category Mini Pills */}
      <div className="flex flex-wrap gap-1.5 pt-1 text-[11px] text-muted-foreground">
        <span className="rounded bg-muted px-2 py-0.5">Food: {review.foodQuality}/5</span>
        <span className="rounded bg-muted px-2 py-0.5">Taste: {review.taste}/5</span>
        <span className="rounded bg-muted px-2 py-0.5">Portion: {review.portionSize}/5</span>
        <span className="rounded bg-muted px-2 py-0.5">Service: {review.service}/5</span>
        <span className="rounded bg-muted px-2 py-0.5">Clean: {review.cleanliness}/5</span>
        <span className="rounded bg-muted px-2 py-0.5">Atmosphere: {review.atmosphere}/5</span>
        <span className="rounded bg-muted px-2 py-0.5">Value: {review.valueForMoney}/5</span>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between gap-2 border-t pt-2.5">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={isVoting}
          onClick={handleToggleHelpful}
          className={cn(
            "h-7 px-2.5 text-xs",
            isHelpful ? "bg-orange-50 font-semibold text-orange-700" : "text-muted-foreground"
          )}
        >
          <ThumbsUp className={cn("mr-1.5 h-3.5 w-3.5", isHelpful && "fill-orange-600 text-orange-600")} />
          Helpful ({helpfulCount})
        </Button>

        <div className="flex items-center gap-2">
          {isAuthor ? (
          <>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setIsEditing(true)}
              className="h-7 px-2 text-xs"
            >
              <Pencil className="mr-1 h-3.5 w-3.5" />
              Edit
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isDeleting}
              onClick={handleDelete}
              className="h-7 px-2 text-xs text-destructive hover:text-destructive"
            >
              <Trash2 className="mr-1 h-3.5 w-3.5" />
              {isDeleting ? "Deleting..." : "Delete"}
            </Button>
          </>
        ) : currentUserId ? (
          <ReportDialog targetType="review" reviewId={review._id} />
        ) : null}
        </div>
      </div>
    </article>
  );
}

