"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { authClient, type AppSessionUser } from "@/lib/auth-client";
import { API_BASE_URL } from "@/lib/api";
import { RestaurantSubmissionForm } from "@/components/restaurants/RestaurantSubmissionForm";
import type { Restaurant } from "@/types/restaurant";

function EditSubmissionContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const user = session?.user as AppSessionUser | undefined;

  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!isPending && !user) {
      router.replace(`/login?redirect=/my-restaurants/${params.id}/edit`);
      return;
    }
    if (!user || !params.id) return;

    let cancelled = false;
    fetch(`${API_BASE_URL}/api/restaurants/submission/${params.id}`, {
      credentials: "include",
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not load submission.");
        return data.restaurant as Restaurant;
      })
      .then((doc) => {
        if (!cancelled) setRestaurant(doc);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load submission.");
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isPending, user, params.id, router]);

  if (isPending || isLoading) {
    return (
      <div className="container mx-auto max-w-4xl px-4 py-12 text-sm text-muted-foreground">
        Loading editor...
      </div>
    );
  }

  if (error || !restaurant) {
    return (
      <div className="container mx-auto max-w-4xl px-4 py-12 space-y-4">
        <p className="text-sm text-destructive">{error || "Submission not found."}</p>
        <Link href="/my-restaurants" className="text-sm text-orange-600 hover:underline">
          Back to My Restaurants
        </Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-4xl px-4 py-10 space-y-6">
      <div>
        <Link
          href={`/my-restaurants/${restaurant._id}`}
          className="inline-flex items-center text-sm text-muted-foreground hover:text-orange-600"
        >
          <ArrowLeft className="mr-1.5 h-4 w-4" />
          Back to Submission Details
        </Link>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight">
          Edit Restaurant Submission
        </h1>
      </div>

      <RestaurantSubmissionForm mode="edit" initialRestaurant={restaurant} />
    </div>
  );
}

export default function EditSubmissionPage() {
  return (
    <Suspense
      fallback={
        <div className="container mx-auto max-w-4xl px-4 py-12 text-sm text-muted-foreground">
          Loading editor...
        </div>
      }
    >
      <EditSubmissionContent />
    </Suspense>
  );
}

