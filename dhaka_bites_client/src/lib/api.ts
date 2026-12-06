import type { RestaurantDetailResponse, RestaurantsResponse } from "@/types/restaurant";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

/**
 * Resolves local `/uploads/...` paths against the Express backend origin.
 */
export function resolveImageUrl(imageUrl?: string): string | undefined {
  if (!imageUrl) return undefined;
  if (imageUrl.startsWith("/uploads/")) {
    return `${API_BASE_URL}${imageUrl}`;
  }
  return imageUrl;
}

export interface RestaurantQueryParams {
  search?: string;
  area?: string;
  cuisine?: string;
  priceRange?: string;
  minRating?: string;
  sort?: string;
}

/**
 * Fetches restaurants from the Express backend with optional query filters.
 */
export async function fetchRestaurants(
  params: RestaurantQueryParams = {}
): Promise<RestaurantsResponse> {
  const url = new URL(`${API_BASE_URL}/api/restaurants`);

  Object.entries(params).forEach(([key, value]) => {
    if (value && value !== "all") {
      url.searchParams.set(key, value);
    }
  });

  const res = await fetch(url.toString(), {
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Failed to load restaurants (HTTP ${res.status})`);
  }

  return res.json();
}

/**
 * Fetches a single restaurant by slug along with rating breakdown and reviews.
 */
export async function fetchRestaurantBySlug(
  slug: string,
  options: { sort?: string; page?: number; limit?: number } = {}
): Promise<RestaurantDetailResponse | null> {
  const url = new URL(`${API_BASE_URL}/api/restaurants/${encodeURIComponent(slug)}`);
  if (options.sort) url.searchParams.set("sort", options.sort);
  if (options.page) url.searchParams.set("page", String(options.page));
  if (options.limit) url.searchParams.set("limit", String(options.limit));

  const res = await fetch(url.toString(), {
    cache: "no-store",
  });

  if (res.status === 404) {
    return null;
  }

  if (!res.ok) {
    throw new Error(`Failed to load restaurant details (HTTP ${res.status})`);
  }

  return res.json();
}
