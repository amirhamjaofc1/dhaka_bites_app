"use client";

import { Suspense, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Globe,
  MapPin,
  MessageSquare,
  Phone,
  Shield,
  User,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { authClient, type AppSessionUser } from "@/lib/auth-client";
import { API_BASE_URL, resolveImageUrl } from "@/lib/api";
import { PRICE_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { Restaurant } from "@/types/restaurant";

const MiniRestaurantMap = dynamic(
  () => import("@/components/map/MiniRestaurantMap").then((m) => m.MiniRestaurantMap),
  { ssr: false }
);

function AdminSubmissionInspectionContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const user = session?.user as AppSessionUser | undefined;
  const isAdmin = user?.role === "admin";

  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isPending && !user) {
      router.replace(`/login?redirect=/admin/submissions/${params.id}`);
      return;
    }
    if (!isPending && user && !isAdmin) {
      router.replace("/");
      return;
    }
    if (!isAdmin || !params.id) return;

    let cancelled = false;
    fetch(`${API_BASE_URL}/api/restaurants/submission/${params.id}`, {
      credentials: "include",
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to load submission.");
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
  }, [isPending, user, isAdmin, params.id, router]);

  async function handleDecision(action: "approve" | "request_update" | "reject") {
    if (!restaurant) return;
    setError(null);
    setNotice(null);

    if ((action === "request_update" || action === "reject") && message.trim().length < 3) {
      setError("Please enter a clear message explaining the update needed or rejection reason.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(
        `${API_BASE_URL}/api/admin/submissions/${restaurant._id}/review`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            action,
            ...(message.trim() ? { message: message.trim() } : {}),
          }),
        }
      );

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to submit decision.");
        setIsSubmitting(false);
        return;
      }

      setRestaurant(data.restaurant);
      setMessage("");
      setNotice(
        action === "approve"
          ? "Restaurant approved and published live!"
          : action === "request_update"
            ? "Update request sent to the owner."
            : "Submission rejected."
      );
    } catch {
      setError("Network error submitting decision.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isPending || isLoading || !isAdmin) {
    return (
      <div className="container mx-auto max-w-6xl px-4 py-12 text-sm text-muted-foreground">
        Loading submission inspection...
      </div>
    );
  }

  if (!restaurant) {
    return (
      <div className="container mx-auto max-w-4xl px-4 py-12 space-y-4">
        <p className="text-sm text-destructive">{error || "Submission not found."}</p>
        <Link href="/admin" className={buttonVariants({ variant: "outline" })}>
          Back to Admin Console
        </Link>
      </div>
    );
  }

  const status = restaurant.approvalStatus || "pending";
  const price = PRICE_LABELS[restaurant.priceRange] || PRICE_LABELS.moderate;
  const imgSrc = resolveImageUrl(restaurant.imageUrl);

  return (
    <div className="container mx-auto max-w-6xl px-4 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin"
          className="inline-flex items-center text-sm text-muted-foreground hover:text-orange-600"
        >
          <ArrowLeft className="mr-1.5 h-4 w-4" />
          Back to Admin Dashboard
        </Link>

        <div className="flex items-center gap-2 text-xs font-semibold text-orange-700">
          <Shield className="h-4 w-4" />
          Admin Verification Inspection
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-50 p-3 text-sm text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Full Submission Details */}
        <div className="lg:col-span-8 space-y-6">
          <Card>
            <CardContent className="p-6 space-y-5">
              {imgSrc && (
                <div className="h-64 w-full overflow-hidden rounded-xl border">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imgSrc}
                    alt={restaurant.name}
                    className="h-full w-full object-cover"
                  />
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                {status === "approved" ? (
                  <Badge className="bg-emerald-600 text-white">Approved & Live</Badge>
                ) : status === "needs_update" ? (
                  <Badge className="bg-blue-600 text-white">Update Requested</Badge>
                ) : status === "rejected" ? (
                  <Badge variant="destructive">Rejected</Badge>
                ) : (
                  <Badge className="bg-amber-500 text-white">Pending Review</Badge>
                )}
                <Badge variant="secondary">{restaurant.area}</Badge>
                <Badge variant="outline">{restaurant.cuisine}</Badge>
                <Badge variant="outline">
                  {price.symbol} • {price.label}
                </Badge>
              </div>

              <div>
                <h1 className="text-3xl font-extrabold tracking-tight">{restaurant.name}</h1>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {restaurant.description}
                </p>
              </div>

              {restaurant.amenities && restaurant.amenities.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {restaurant.amenities.map((a) => (
                    <Badge key={a} variant="outline" className="bg-orange-50/70 text-orange-800">
                      {a}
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

              {/* Submitter Metadata */}
              <div className="rounded-xl border bg-amber-50/50 p-4 text-xs space-y-1.5">
                <p className="font-semibold flex items-center gap-1.5 text-sm">
                  <User className="h-4 w-4 text-orange-600" />
                  Submitted By
                </p>
                <p>
                  <strong>Name:</strong> {restaurant.submittedByName || "Unknown"} •{" "}
                  <strong>Email:</strong> {restaurant.submittedByEmail || "Not recorded"}
                </p>
                {restaurant.ownershipNote && (
                  <p>
                    <strong>Ownership Note:</strong> {restaurant.ownershipNote}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Review Thread Timeline */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Admin ↔ Owner Message Thread</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {!restaurant.reviewThread || restaurant.reviewThread.length === 0 ? (
                <p className="text-xs text-muted-foreground">No thread history yet.</p>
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

        {/* Right: Map Pin + 3-Way Admin Decision Panel */}
        <div className="lg:col-span-4 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Pinned Coordinates</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <MiniRestaurantMap
                name={restaurant.name}
                latitude={restaurant.latitude}
                longitude={restaurant.longitude}
                className="h-64"
              />
              <p className="text-xs text-center text-muted-foreground">
                {restaurant.latitude.toFixed(5)}, {restaurant.longitude.toFixed(5)}
              </p>
            </CardContent>
          </Card>

          <Card className="border-orange-300/60">
            <CardHeader>
              <CardTitle className="text-base">3-Way Verification Decision</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="admin-decision-msg">
                  Message to Owner (required for Update Request / Reject)
                </Label>
                <textarea
                  id="admin-decision-msg"
                  rows={4}
                  maxLength={1000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="e.g., Please update the street address or upload a clearer photo..."
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>

              <div className="flex flex-col gap-2.5">
                <Button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleDecision("approve")}
                  className="btn-3d btn-sheen w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                >
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  Approve & Publish
                </Button>

                <Button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleDecision("request_update")}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold"
                >
                  <MessageSquare className="mr-2 h-4 w-4" />
                  Request Update
                </Button>

                <Button
                  type="button"
                  variant="destructive"
                  disabled={isSubmitting}
                  onClick={() => handleDecision("reject")}
                  className="w-full font-semibold"
                >
                  <XCircle className="mr-2 h-4 w-4" />
                  Reject Post
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function AdminSubmissionInspectionPage() {
  return (
    <Suspense
      fallback={
        <div className="container mx-auto max-w-6xl px-4 py-12 text-sm text-muted-foreground">
          Loading submission inspection...
        </div>
      }
    >
      <AdminSubmissionInspectionContent />
    </Suspense>
  );
}

