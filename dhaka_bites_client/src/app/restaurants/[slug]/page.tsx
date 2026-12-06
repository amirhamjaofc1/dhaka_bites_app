import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { RestaurantDetailView } from "@/components/restaurants/RestaurantDetailView";
import { fetchRestaurantBySlug } from "@/lib/api";

export const metadata: Metadata = {
  title: "Restaurant Details",
  description: "Read community reviews, 7-category scores, and location details on Dhaka Bites.",
};

async function RestaurantDetailLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();
  const { slug } = await params;
  const data = await fetchRestaurantBySlug(slug);

  if (!data) {
    notFound();
  }

  return <RestaurantDetailView initialData={data} />;
}

export default function RestaurantDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="container mx-auto max-w-6xl px-4 py-12 text-sm text-muted-foreground">
          Loading restaurant details...
        </div>
      }
    >
      <RestaurantDetailLoader params={params} />
    </Suspense>
  );
}

