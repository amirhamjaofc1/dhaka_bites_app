import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import {
  MapPin,
  Search,
  ShieldCheck,
  Star,
  ArrowRight,
  Utensils,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TiltCard3D } from "@/components/ui/TiltCard3D";
import { RestaurantCard } from "@/components/restaurants/RestaurantCard";
import { RestaurantCardSkeletonGrid } from "@/components/restaurants/RestaurantCardSkeleton";
import { Hero3DShowcase } from "@/components/home/Hero3DShowcase";
import { fetchRestaurants } from "@/lib/api";
import type { Restaurant } from "@/types/restaurant";
import { cn } from "@/lib/utils";

const FEATURED_CUISINES = [
  "Biryani & Mughlai",
  "Traditional Bengali",
  "Burgers & Fast Casual",
  "Street Food & Snacks",
  "Kabab & BBQ",
  "Pan-Asian",
];

async function FeaturedRestaurantsList() {
  // Opt into request-time rendering for Next.js 16 cacheComponents compatibility
  await connection();

  let popularRestaurants: Restaurant[] = [];
  let fetchFailed = false;

  try {
    const data = await fetchRestaurants({ sort: "highest_rated" });
    popularRestaurants = data.restaurants.slice(0, 6);
  } catch {
    fetchFailed = true;
  }

  if (fetchFailed) {
    return (
      <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
        Start the Express API server (<code className="font-mono">npx tsx index.ts</code> on
        port 5000) to load seeded restaurants here.
      </div>
    );
  }

  if (popularRestaurants.length === 0) {
    return (
      <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
        No restaurants seeded yet. Run <code className="font-mono">npx tsx seed/seed.ts</code>{" "}
        inside <code className="font-mono">dhaka-bites_server</code>.
      </div>
    );
  }

  return (
    <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
      {popularRestaurants.map((restaurant) => (
        <RestaurantCard key={restaurant._id} restaurant={restaurant} />
      ))}
    </div>
  );
}

async function NewlyApprovedRestaurantsList() {
  await connection();

  let newestRestaurants: Restaurant[] = [];
  try {
    const data = await fetchRestaurants({ sort: "newest" });
    newestRestaurants = data.restaurants.slice(0, 3);
  } catch {
    newestRestaurants = [];
  }

  if (newestRestaurants.length === 0) {
    return null;
  }

  return (
    <section className="container mx-auto max-w-6xl px-4 pb-14">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">
            Newly Approved on Dhaka Bites
          </h2>
          <p className="text-sm text-muted-foreground">
            Freshly verified restaurants ready for your first review
          </p>
        </div>
        <Link
          href="/explore"
          className="inline-flex items-center text-sm font-medium text-orange-600 hover:underline"
        >
          Explore newest
          <ArrowRight className="ml-1 h-4 w-4" />
        </Link>
      </div>
      <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
        {newestRestaurants.map((restaurant) => (
          <RestaurantCard key={restaurant._id} restaurant={restaurant} />
        ))}
      </div>
    </section>
  );
}

export default function HomePage() {

  return (
    <div className="flex flex-col">
      {/* Split 3D Hero Section */}
      <section className="relative overflow-hidden border-b bg-gradient-to-br from-orange-50 via-amber-50/40 to-background py-14 md:py-20">
        <div className="container mx-auto grid max-w-6xl items-center gap-10 px-4 lg:grid-cols-12">
          {/* Left Column: Headline, Glass Search, 3D CTAs */}
          <div className="lg:col-span-7 text-center lg:text-left">
            <Badge variant="secondary" className="mb-4 bg-orange-100 text-orange-800 border border-orange-200">
              10+ Dhaka Areas • 7-Point Ratings • Live OpenStreetMap
            </Badge>
            <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl md:text-6xl">
              Discover Honest Food Reviews Across{" "}
              <span className="bg-gradient-to-r from-orange-600 via-amber-500 to-orange-700 bg-clip-text text-transparent">
                Dhaka
              </span>
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base text-muted-foreground sm:text-lg lg:mx-0">
              Explore restaurants from Old Dhaka to Uttara, compare detailed 7-category
              ratings, and make informed dining decisions backed by community reviews.
            </p>

            {/* Floating Glassmorphic Quick Search Form */}
            <form
              action="/explore"
              method="GET"
              className="glass-panel mx-auto mt-8 flex max-w-xl flex-col gap-2 rounded-xl p-2 sm:flex-row lg:mx-0"
            >
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-3 h-4 w-4 text-orange-600" />
                <input
                  type="text"
                  name="search"
                  placeholder="Search Kachchi, Dhanmondi, Fuchka, Burgers..."
                  className="h-10 w-full rounded-lg bg-background/85 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-orange-600"
                />
              </div>
              <button
                type="submit"
                className={cn(
                  buttonVariants({ size: "default" }),
                  "btn-3d btn-sheen rounded-xl bg-gradient-to-r from-orange-600 to-orange-500 hover:from-orange-700 hover:to-orange-600 text-white h-10 px-6 font-semibold"
                )}
              >
                Search
              </button>
            </form>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
              <Link
                href="/map"
                className={cn(
                  buttonVariants({ variant: "outline", size: "sm" }),
                  "btn-3d-outline rounded-full px-4 text-foreground font-medium"
                )}
              >
                <MapPin className="mr-1.5 h-4 w-4 text-orange-600" />
                Open Interactive Dhaka Map
              </Link>
              <Link
                href="/explore"
                className={cn(
                  buttonVariants({ variant: "ghost", size: "sm" }),
                  "rounded-full hover:bg-orange-100/70 hover:text-orange-700"
                )}
              >
                Browse All Restaurants
                <ArrowRight className="ml-1.5 h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Right Column: Interactive 3D Floating Stack */}
          <div className="lg:col-span-5">
            <Hero3DShowcase />
          </div>
        </div>
      </section>

      {/* Explore by Cuisine */}
      <section className="container mx-auto max-w-6xl px-4 pt-14">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-xl font-bold tracking-tight">Explore by Cuisine</h2>
            <p className="text-sm text-muted-foreground">
              Jump straight to popular food categories in Dhaka
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          {FEATURED_CUISINES.map((cuisine) => (
            <Link
              key={cuisine}
              href={`/explore?cuisine=${encodeURIComponent(cuisine)}`}
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "btn-3d-outline rounded-full px-4 py-2 text-foreground font-medium"
              )}
            >
              <span className="mr-2 flex h-5 w-5 items-center justify-center rounded-full bg-orange-100 text-orange-600">
                <Utensils className="h-3 w-3" />
              </span>
              {cuisine}
            </Link>
          ))}
        </div>
      </section>

      {/* Popular Restaurants from MongoDB */}
      <section className="container mx-auto max-w-6xl px-4 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">
              Featured Dhaka Restaurants
            </h2>
            <p className="text-sm text-muted-foreground">
              Top-rated neighborhood spots curated from community reviews
            </p>
          </div>
          <Link
            href="/explore"
            className="inline-flex items-center text-sm font-medium text-orange-600 hover:underline"
          >
            View all restaurants
            <ArrowRight className="ml-1 h-4 w-4" />
          </Link>
        </div>

        <Suspense fallback={<RestaurantCardSkeletonGrid count={6} />}>
          <FeaturedRestaurantsList />
        </Suspense>
      </section>

      {/* Newly Approved Restaurants */}
      <Suspense fallback={null}>
        <NewlyApprovedRestaurantsList />
      </Suspense>

      {/* How Dhaka Bites Works */}
      <section className="border-t bg-muted/20 py-16">
        <div className="container mx-auto max-w-6xl px-4">
          <h2 className="text-2xl font-bold tracking-tight text-center mb-10">
            How Dhaka Bites Keeps Reviews Helpful & Transparent
          </h2>
          <div className="grid gap-7 md:grid-cols-3">
            <TiltCard3D maxTilt={7}>
              <Card className="preserve-3d card-3d-rim relative h-full overflow-hidden rounded-2xl bg-card/95 p-1">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-4 top-2 text-5xl font-black text-orange-500/10"
                >
                  01
                </span>
                <CardHeader className="preserve-3d">
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-lg transition-transform duration-300 group-hover:[transform:translateZ(24px)]">
                    <MapPin className="h-6 w-6" />
                  </div>
                  <CardTitle className="text-lg">1. Map-First Discovery</CardTitle>
                </CardHeader>
                <CardContent className="text-sm leading-relaxed text-muted-foreground">
                  Built with OpenStreetMap and Leaflet so you can spot dining options across
                  Dhaka neighborhoods before you travel through traffic.
                </CardContent>
              </Card>
            </TiltCard3D>

            <TiltCard3D maxTilt={7}>
              <Card className="preserve-3d card-3d-rim relative h-full overflow-hidden rounded-2xl bg-card/95 p-1">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-4 top-2 text-5xl font-black text-orange-500/10"
                >
                  02
                </span>
                <CardHeader className="preserve-3d">
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-lg transition-transform duration-300 group-hover:[transform:translateZ(24px)]">
                    <Star className="h-6 w-6" />
                  </div>
                  <CardTitle className="text-lg">2. 7-Category Breakdown</CardTitle>
                </CardHeader>
                <CardContent className="text-sm leading-relaxed text-muted-foreground">
                  Every review scores food quality, taste, portion size, service, cleanliness,
                  environment, and value for money—strictly one active review per user.
                </CardContent>
              </Card>
            </TiltCard3D>

            <TiltCard3D maxTilt={7}>
              <Card className="preserve-3d card-3d-rim relative h-full overflow-hidden rounded-2xl bg-card/95 p-1">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-4 top-2 text-5xl font-black text-orange-500/10"
                >
                  03
                </span>
                <CardHeader className="preserve-3d">
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-lg transition-transform duration-300 group-hover:[transform:translateZ(24px)]">
                    <ShieldCheck className="h-6 w-6" />
                  </div>
                  <CardTitle className="text-lg">3. Honest Verification Labels</CardTitle>
                </CardHeader>
                <CardContent className="text-sm leading-relaxed text-muted-foreground">
                  Includes a clearly labeled demo email & QR mobile camera check without storing
                  biometrics, and never fakes real-world visit proof.
                </CardContent>
              </Card>
            </TiltCard3D>
          </div>
        </div>
      </section>
    </div>
  );
}