"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { authClient, type AppSessionUser } from "@/lib/auth-client";
import { RestaurantSubmissionForm } from "@/components/restaurants/RestaurantSubmissionForm";

export default function SubmitRestaurantPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const user = session?.user as AppSessionUser | undefined;

  useEffect(() => {
    if (!isPending && !user) {
      router.replace("/login?redirect=/submit-restaurant");
    }
  }, [isPending, user, router]);

  if (isPending || !user) {
    return (
      <div className="container mx-auto max-w-4xl px-4 py-12 text-sm text-muted-foreground">
        Checking authentication...
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-4xl px-4 py-10 space-y-6">
      <div className="rounded-2xl border border-orange-200/60 bg-gradient-to-r from-orange-50 via-amber-50/50 to-background p-6">
        <h1 className="text-3xl font-extrabold tracking-tight">
          Add a Dhaka Restaurant
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Upload a photo, pin the location on the Dhaka map, and submit your restaurant for
          administrator verification.
        </p>
      </div>

      <RestaurantSubmissionForm mode="create" />
    </div>
  );
}
