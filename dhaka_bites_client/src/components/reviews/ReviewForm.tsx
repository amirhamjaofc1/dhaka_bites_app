"use client";

import { useState } from "react";
import { AlertCircle, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { API_BASE_URL } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { Review } from "@/types/restaurant";

const CATEGORY_FIELDS = [
  { key: "foodQuality", label: "Food Quality" },
  { key: "taste", label: "Taste" },
  { key: "portionSize", label: "Portion Size" },
  { key: "service", label: "Service" },
  { key: "cleanliness", label: "Cleanliness" },
  { key: "atmosphere", label: "Atmosphere" },
  { key: "valueForMoney", label: "Value for Money" },
] as const;

type CategoryKey = (typeof CATEGORY_FIELDS)[number]["key"];

function StarPicker({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (val: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-sm font-medium">{label}</span>
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => onChange(star)}
            aria-label={`${label}: ${star} stars`}
            className="p-0.5 transition-transform hover:scale-110"
          >
            <Star
              className={cn(
                "h-4 w-4",
                star <= value
                  ? "fill-amber-500 text-amber-500"
                  : "text-muted-foreground/30"
              )}
            />
          </button>
        ))}
      </div>
    </div>
  );
}

interface ReviewFormProps {
  restaurantId: string;
  existingReview?: Review;
  onSuccess: () => void;
  onCancel?: () => void;
}

export function ReviewForm({
  restaurantId,
  existingReview,
  onSuccess,
  onCancel,
}: ReviewFormProps) {
  const isEditing = Boolean(existingReview);

  const [overallRating, setOverallRating] = useState(existingReview?.overallRating ?? 5);
  const [categories, setCategories] = useState<Record<CategoryKey, number>>({
    foodQuality: existingReview?.foodQuality ?? 5,
    taste: existingReview?.taste ?? 5,
    portionSize: existingReview?.portionSize ?? 4,
    service: existingReview?.service ?? 4,
    cleanliness: existingReview?.cleanliness ?? 4,
    atmosphere: existingReview?.atmosphere ?? 4,
    valueForMoney: existingReview?.valueForMoney ?? 4,
  });

  const [pricePaidBdt, setPricePaidBdt] = useState(
    existingReview?.pricePaidBdt !== undefined ? String(existingReview.pricePaidBdt) : ""
  );
  const [visitDate, setVisitDate] = useState(
    existingReview?.visitDate ? existingReview.visitDate.slice(0, 10) : ""
  );
  const [demoVisitStatus, setDemoVisitStatus] = useState<"unverified" | "demo_self_reported">(
    existingReview?.demoVisitStatus ?? "unverified"
  );
  const [body, setBody] = useState(existingReview?.body ?? "");

  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const trimmedBody = body.trim();
    if (trimmedBody.length < 20) {
      setError("Please write at least 20 characters describing your dining experience.");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        ...(isEditing ? {} : { restaurantId }),
        overallRating,
        ...categories,
        ...(pricePaidBdt.trim() ? { pricePaidBdt: Number(pricePaidBdt) } : {}),
        ...(visitDate ? { visitDate } : {}),
        body: trimmedBody,
        demoVisitStatus,
      };

      const endpoint = isEditing
        ? `${API_BASE_URL}/api/reviews/${existingReview!._id}`
        : `${API_BASE_URL}/api/reviews`;

      const res = await fetch(endpoint, {
        method: isEditing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save review.");
        setIsSubmitting(false);
        return;
      }

      onSuccess();
    } catch {
      setError("Network error saving review.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5 rounded-xl border bg-card p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">
          {isEditing ? "Edit Your Review" : "Write a Community Review"}
        </h3>
        {onCancel && (
          <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Overall Rating */}
      <div className="rounded-lg border bg-muted/30 p-3">
        <StarPicker
          label="Overall Experience"
          value={overallRating}
          onChange={setOverallRating}
        />
      </div>

      {/* 7 Category Ratings */}
      <div className="grid gap-3 sm:grid-cols-2">
        {CATEGORY_FIELDS.map((field) => (
          <div key={field.key} className="rounded-lg border p-2.5">
            <StarPicker
              label={field.label}
              value={categories[field.key]}
              onChange={(val) =>
                setCategories((prev) => ({ ...prev, [field.key]: val }))
              }
            />
          </div>
        ))}
      </div>

      {/* Optional Price Paid & Visit Date */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="price-bdt">Approx. Price Paid (BDT ৳, optional)</Label>
          <Input
            id="price-bdt"
            type="number"
            min={0}
            max={500000}
            value={pricePaidBdt}
            onChange={(e) => setPricePaidBdt(e.target.value)}
            placeholder="e.g. 650"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="visit-date">Visit Date (optional)</Label>
          <Input
            id="visit-date"
            type="date"
            value={visitDate}
            onChange={(e) => setVisitDate(e.target.value)}
          />
        </div>
      </div>

      {/* Honest Demo Visit Status */}
      <label className="flex items-start gap-2.5 rounded-lg border bg-amber-50/60 p-3 text-xs text-stone-700 cursor-pointer">
        <input
          type="checkbox"
          checked={demoVisitStatus === "demo_self_reported"}
          onChange={(e) =>
            setDemoVisitStatus(e.target.checked ? "demo_self_reported" : "unverified")
          }
          className="mt-0.5 h-4 w-4 accent-orange-600"
        />
        <span>
          <strong>Demo visit status — not verified proof:</strong> Check if you self-report
          having dined here recently. (Dhaka Bites does not verify receipts or GPS check-ins.)
        </span>
      </label>

      {/* Review Body */}
      <div className="space-y-1.5">
        <Label htmlFor="review-body">Your Review (20–2000 characters)</Label>
        <textarea
          id="review-body"
          rows={4}
          required
          minLength={20}
          maxLength={2000}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Share details on the dishes you tried, portion sizes, hygiene, waiting time, and value..."
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-orange-600"
        />
        <p className="text-right text-[11px] text-muted-foreground">
          {body.length} / 2000 characters
        </p>
      </div>

      <Button
        type="submit"
        disabled={isSubmitting}
        className="w-full bg-orange-600 hover:bg-orange-700 text-white"
      >
        {isSubmitting
          ? "Saving Review..."
          : isEditing
            ? "Save Review Changes"
            : "Publish Review"}
      </Button>
    </form>
  );
}

