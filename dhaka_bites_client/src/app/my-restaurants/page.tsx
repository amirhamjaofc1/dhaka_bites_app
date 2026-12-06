"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  Eye,
  MessageSquare,
  Pencil,
  PlusCircle,
  Store,
  Trash2,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { authClient, type AppSessionUser } from "@/lib/auth-client";
import { API_BASE_URL, resolveImageUrl } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { Restaurant } from "@/types/restaurant";

export default function MyRestaurantsPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const user = session?.user as AppSessionUser | undefined;

  const [submissions, setSubmissions] = useState<Restaurant[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!isPending && !user) {
      router.replace("/login?redirect=/my-restaurants");
      return;
    }
    if (!user) return;

    let cancelled = false;
    fetch(`${API_BASE_URL}/api/restaurants/my-submissions`, {
      credentials: "include",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data) {
          setSubmissions(data.restaurants || []);
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isPending, user, router]);

  async function handleDelete(item: Restaurant) {
    if (!window.confirm(`Delete "${item.name}"? This cannot be undone.`)) return;
    const res = await fetch(`${API_BASE_URL}/api/restaurants/submission/${item._id}`, {
      method: "DELETE",
      credentials: "include",
    });
    if (res.ok) {
      setSubmissions((prev) => prev.filter((r) => r._id !== item._id));
    }
  }

  if (isPending || !user) {
    return (
      <div className="container mx-auto max-w-5xl px-4 py-12 text-sm text-muted-foreground">
        Loading your submissions...
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-5xl px-4 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">My Restaurant Submissions</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            View full submission details, respond to admin feedback, edit, or delete your posts.
          </p>
        </div>
        <Link
          href="/submit-restaurant"
          className={cn(
            buttonVariants({ size: "sm" }),
            "btn-3d btn-sheen bg-orange-600 hover:bg-orange-700 text-white"
          )}
        >
          <PlusCircle className="mr-1.5 h-4 w-4" />
          Add Restaurant
        </Link>
      </div>

      {isLoading ? (
        <div className="rounded-xl border p-8 text-center text-sm text-muted-foreground">
          Loading submissions...
        </div>
      ) : submissions.length === 0 ? (
        <div className="rounded-xl border border-dashed p-12 text-center space-y-3">
          <Store className="mx-auto h-8 w-8 text-muted-foreground" />
          <h3 className="font-semibold">No restaurant submissions yet</h3>
          <p className="text-sm text-muted-foreground">
            Know a great Dhaka spot or own a restaurant? Submit it for community discovery.
          </p>
          <Link
            href="/submit-restaurant"
            className={cn(
              buttonVariants({ size: "sm" }),
              "bg-orange-600 hover:bg-orange-700 text-white"
            )}
          >
            Submit a Restaurant
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {submissions.map((item) => {
            const status = item.approvalStatus || "pending";
            const imgSrc = resolveImageUrl(item.imageUrl);
            const feedback = item.adminFeedback || item.rejectionReason;

            return (
              <div
                key={item._id}
                className="card-3d-rim flex flex-col gap-4 rounded-2xl bg-card p-5 sm:flex-row"
              >
                {imgSrc && (
                  <Link
                    href={`/my-restaurants/${item._id}`}
                    className="h-32 w-full shrink-0 overflow-hidden rounded-xl border sm:w-44"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imgSrc}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  </Link>
                )}

                <div className="flex-1 space-y-2.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <Link
                        href={`/my-restaurants/${item._id}`}
                        className="font-bold text-lg hover:text-orange-600 transition-colors"
                      >
                        {item.name}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {item.area} • {item.cuisine} • {item.address}
                      </p>
                    </div>

                    {status === "approved" ? (
                      <Badge className="bg-emerald-600 text-white">
                        <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                        Approved & Live
                      </Badge>
                    ) : status === "needs_update" ? (
                      <Badge className="bg-blue-600 text-white">
                        <MessageSquare className="mr-1 h-3.5 w-3.5" />
                        Update Requested by Admin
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
                  </div>

                  <p className="line-clamp-2 text-sm text-muted-foreground">{item.description}</p>

                  {feedback && (status === "needs_update" || status === "rejected") && (
                    <div
                      className={cn(
                        "rounded-lg border p-2.5 text-xs",
                        status === "needs_update"
                          ? "border-blue-400/50 bg-blue-50 text-blue-950"
                          : "border-destructive/40 bg-destructive/10 text-destructive"
                      )}
                    >
                      <strong>Admin Message:</strong> {feedback}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Link
                      href={`/my-restaurants/${item._id}`}
                      className={cn(
                        buttonVariants({ variant: "outline", size: "sm" }),
                        "btn-3d-outline"
                      )}
                    >
                      <Eye className="mr-1.5 h-3.5 w-3.5" />
                      Full Details
                    </Link>
                    <Link
                      href={`/my-restaurants/${item._id}/edit`}
                      className={buttonVariants({ variant: "outline", size: "sm" })}
                    >
                      <Pencil className="mr-1.5 h-3.5 w-3.5" />
                      {status === "needs_update" ? "Edit & Resubmit" : "Edit"}
                    </Link>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(item)}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="mr-1 h-3.5 w-3.5" />
                      Delete
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
