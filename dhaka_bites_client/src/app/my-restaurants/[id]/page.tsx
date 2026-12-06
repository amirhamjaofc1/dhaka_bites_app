"use client";

import { Suspense, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  Globe,
  MapPin,
  MessageSquare,
  Pencil,
  Phone,
  Trash2,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { authClient, type AppSessionUser } from "@/lib/auth-client";
import { API_BASE_URL, resolveImageUrl } from "@/lib/api";
import { PRICE_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { Restaurant } from "@/types/restaurant";

const MiniRestaurantMap = dynamic(
  () => import("@/components/map/MiniRestaurantMap").then((m) => m.MiniRestaurantMap),
  { ssr: false }
);

function OwnerSubmissionDetailContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const user = session?.user as AppSessionUser | undefined;

  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!isPending && !user) {
      router.replace(`/login?redirect=/my-restaurants/${params.id}`);
      return;
    }
    if (!user || !params.id) return;

    let cancelled = false;
    fetch(`${API_BASE_URL}/api/restaurants/submission/${params.id}`, {
      credentials: "include",
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to load submission.");
        }
        return data.restaurant as Restaurant;
      })
      .then((doc) => {
        if (!cancelled) setRestaurant(doc);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load submission.");
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isPending, user, params.id, router]);

  async function handleDelete() {
    if (!restaurant) return;
    if (!window.confirm(`Delete "${restaurant.name}" permanently?`)) return;
    const res = await fetch(
      `${API_BASE_URL}/api/restaurants/submission/${restaurant._id}`,
      {
        method: "DELETE",
        credentials: "include",
      }
    );
    if (res.ok) {
      router.push("/my-restaurants");
      router.refresh();
    }
  }

  if (isPending || isLoading) {
    return (
      <div className="container mx-auto max-w-5xl px-4 py-12 text-sm text-muted-foreground">
        Loading submission details...
      </div>
    );
  }

  if (error || !restaurant) {
    return (
      <div className="container mx-auto max-w-4xl px-4 py-12 space-y-4">
        <p className="text-sm text-destructive font-medium">
          {error || "Submission not found."}
        </p>
        <Link href="/my-restaurants" className={buttonVariants({ variant: "outline" })}>
          Back to My Restaurants
        </Link>
      </div>
    );
  }

  const status = restaurant.approvalStatus || "pending";
  const price = PRICE_LABELS[restaurant.priceRange] || PRICE_LABELS.moderate;
  const imgSrc = resolveImageUrl(restaurant.imageUrl);
  const feedback = restaurant.adminFeedback || restaurant.rejectionReason;

  return (
    <div className="container mx-auto max-w-5xl px-4 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/my-restaurants"
          className="inline-flex items-center text-sm text-muted-foreground hover:text-orange-600"
        >
          <ArrowLeft className="mr-1.5 h-4 w-4" />
          Back to My Restaurants
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {status === "approved" && (
            <Link
              href={`/restaurants/${restaurant.slug}`}
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
            >
              View Public Page
              <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
            </Link>
          )}
          <Link
            href={`/my-restaurants/${restaurant._id}/edit`}
            className={cn(
              buttonVariants({ size: "sm" }),
              "btn-3d bg-orange-600 hover:bg-orange-700 text-white"
            )}
          >
            <Pencil className="mr-1.5 h-3.5 w-3.5" />
            {status === "needs_update" ? "Edit & Resubmit" : "Edit Post"}
          </Link>
          <Button type="button" variant="destructive" size="sm" onClick={handleDelete}>
            <Trash2 className="mr-1.5 h-3.5 w-3.5" />
            Delete Post
          </Button>
        </div>
      </div>

      {/* Prominent Admin Feedback Banner */}
      {feedback && (status === "needs_update" || status === "rejected") && (
        <div
          className={cn(
            "rounded-2xl border p-5 space-y-1",
            status === "needs_update"
              ? "border-blue-500/50 bg-blue-50 text-blue-950"
              : "border-destructive/50 bg-destructive/10 text-destructive"
          )}
        >
          <p className="font-bold flex items-center gap-2 text-sm">
            <MessageSquare className="h-4 w-4" />
            {status === "needs_update"
              ? "Admin Requested Updates Before Publishing"
              : "Submission Rejected by Administrator"}
          </p>
          <p className="text-sm">{feedback}</p>
        </div>
      )}

      {/* Full Restaurant Preview */}
      <div className="grid gap-6 rounded-2xl border bg-card p-6 shadow-sm lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-4">
          {imgSrc && (
            <div className="h-60 w-full overflow-hidden rounded-xl border">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={imgSrc} alt={restaurant.name} className="h-full w-full object-cover" />
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {status === "approved" ? (
              <Badge className="bg-emerald-600 text-white">
                <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                Approved & Live
              </Badge>
            ) : status === "needs_update" ? (
              <Badge className="bg-blue-600 text-white">
                <MessageSquare className="mr-1 h-3.5 w-3.5" />
                Update Requested
              </Badge>
            ) : status === "rejected" ? (
              <Badge variant="destructive">
                <XCircle className="mr-1 h-3.5 w-3.5" />
                Rejected
              </Badge>
            ) : (
              <Badge className="bg-amber-500 text-white">
                <Clock className="mr-1 h-3.5 w-3.5" />
                Pending Admin Review
              </Badge>
            )}
            <Badge variant="secondary">{restaurant.area}</Badge>
            <Badge variant="outline">{restaurant.cuisine}</Badge>
            <Badge variant="outline">
              {price.symbol} • {price.label}
            </Badge>
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight">{restaurant.name}</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">{restaurant.description}</p>

          {restaurant.amenities && restaurant.amenities.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {restaurant.amenities.map((a) => (
                <Badge key={a} variant="outline" className="bg-orange-50/70 text-orange-800">
                  {a}
                </Badge>
              ))}
            </div>
          )}

          <div className="grid gap-2 rounded-xl border bg-muted/20 p-4 text-sm sm:grid-cols-2">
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

          {restaurant.ownershipNote && (
            <div className="rounded-xl border bg-muted/30 p-3 text-xs">
              <strong>Ownership Note:</strong> {restaurant.ownershipNote}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 space-y-2">
          <MiniRestaurantMap
            name={restaurant.name}
            latitude={restaurant.latitude}
            longitude={restaurant.longitude}
            className="h-72 lg:min-h-[320px]"
          />
          <p className="text-xs text-center text-muted-foreground">
            {restaurant.latitude.toFixed(5)}, {restaurant.longitude.toFixed(5)}
          </p>
        </div>
      </div>

      {/* Review & Message Timeline */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Verification & Message Timeline</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {!restaurant.reviewThread || restaurant.reviewThread.length === 0 ? (
            <p className="text-xs text-muted-foreground">No messages yet.</p>
          ) : (
            restaurant.reviewThread.map((entry, idx) => (
              <div
                key={idx}
                className={cn(
                  "rounded-xl border p-3.5 text-xs space-y-1",
                  entry.senderRole === "admin"
                    ? "border-orange-300/60 bg-orange-50/50"
                    : "bg-muted/20"
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold">
                    {entry.senderName} ({entry.senderRole === "admin" ? "Admin" : "Owner"}) —{" "}
                    <span className="uppercase">{entry.action}</span>
                  </span>
                  <span className="text-muted-foreground">
                    {new Date(entry.createdAt).toLocaleString()}
                  </span>
                </div>
                <p className="text-foreground">{entry.message}</p>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function OwnerSubmissionDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="container mx-auto max-w-5xl px-4 py-12 text-sm text-muted-foreground">
          Loading submission details...
        </div>
      }
    >
      <OwnerSubmissionDetailContent />
    </Suspense>
  );
}

