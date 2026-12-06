import type { Types } from "mongoose";
import { Restaurant } from "../models/Restaurant.js";
import { Review } from "../models/Review.js";

/**
 * Recalculates `averageRating` and `reviewCount` for a restaurant
 * based solely on its `published` reviews.
 */
export async function recalculateRestaurantStats(
  restaurantId: Types.ObjectId | string
): Promise<void> {
  const published = await Review.find({
    restaurantId,
    status: "published",
  })
    .select("overallRating")
    .lean();

  const reviewCount = published.length;
  const averageRating =
    reviewCount > 0
      ? Number(
          (
            published.reduce((sum, r) => sum + r.overallRating, 0) / reviewCount
          ).toFixed(2)
        )
      : 0;

  await Restaurant.findByIdAndUpdate(restaurantId, {
    $set: { averageRating, reviewCount },
  });
}

/**
 * Strips HTML tags to prevent stored XSS in user-submitted text.
 */
export function sanitizePlainText(input: string): string {
  return input.replace(/<[^>]*>/g, "").trim();
}

