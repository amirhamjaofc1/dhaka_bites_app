import { Router, type Response } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { requireAuth, type AuthenticatedRequest } from "../middleware/authGuard.js";
import { reviewLimiter } from "../middleware/rateLimiter.js";
import { Restaurant } from "../models/Restaurant.js";
import { Review } from "../models/Review.js";
import { recalculateRestaurantStats, sanitizePlainText } from "../lib/restaurantStats.js";

const router = Router();

const ratingInt = z.number().int().min(1).max(5);

const createReviewSchema = z.object({
  restaurantId: z.string().refine((id) => mongoose.isValidObjectId(id), "Invalid restaurant ID."),
  overallRating: ratingInt,
  foodQuality: ratingInt,
  taste: ratingInt,
  portionSize: ratingInt,
  service: ratingInt,
  cleanliness: ratingInt,
  atmosphere: ratingInt,
  valueForMoney: ratingInt,
  pricePaidBdt: z.number().min(0).max(500000).optional(),
  visitDate: z.string().optional(),
  body: z.string().transform(sanitizePlainText).pipe(z.string().min(20).max(2000)),
  demoVisitStatus: z.enum(["unverified", "demo_self_reported"]).default("unverified"),
});

const updateReviewSchema = createReviewSchema.omit({ restaurantId: true }).partial();

/**
 * POST /api/reviews
 */
router.post(
  "/",
  requireAuth,
  reviewLimiter,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const parsed = createReviewSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid review data." });
        return;
      }

      const data = parsed.data;
      const restaurant = await Restaurant.findOne({
        _id: data.restaurantId,
        isActive: true,
      });

      if (!restaurant) {
        res.status(404).json({ error: "Restaurant not found." });
        return;
      }

      const visitDateObj =
        data.visitDate && !Number.isNaN(Date.parse(data.visitDate))
          ? new Date(data.visitDate)
          : undefined;

      const review = await Review.create({
        userId: req.user!.id,
        userName: req.user!.name,
        restaurantId: restaurant._id,
        overallRating: data.overallRating,
        foodQuality: data.foodQuality,
        taste: data.taste,
        portionSize: data.portionSize,
        service: data.service,
        cleanliness: data.cleanliness,
        atmosphere: data.atmosphere,
        valueForMoney: data.valueForMoney,
        ...(data.pricePaidBdt !== undefined ? { pricePaidBdt: data.pricePaidBdt } : {}),
        ...(visitDateObj ? { visitDate: visitDateObj } : {}),
        body: data.body,
        demoVisitStatus: data.demoVisitStatus,
        status: "published",
      });

      await recalculateRestaurantStats(restaurant._id);

      res.status(201).json({ review });
    } catch (error: unknown) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        (error as { code?: number }).code === 11000
      ) {
        res.status(409).json({
          error:
            "You already have an active review for this restaurant. Please edit or delete your existing review.",
        });
        return;
      }
      console.error("[POST /api/reviews] Error:", error);
      res.status(500).json({ error: "Failed to submit review." });
    }
  }
);

/**
 * PATCH /api/reviews/:id
 * Author-only edit.
 */
router.patch("/:id", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = String(req.params.id || "");
    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({ error: "Invalid review ID." });
      return;
    }

    const review = await Review.findById(id);
    if (!review || review.status === "removed") {
      res.status(404).json({ error: "Review not found." });
      return;
    }

    if (review.userId !== req.user!.id) {
      res.status(403).json({ error: "You can only edit your own reviews." });
      return;
    }

    const parsed = updateReviewSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid update data." });
      return;
    }

    const updates = parsed.data;
    if (updates.overallRating !== undefined) review.overallRating = updates.overallRating;
    if (updates.foodQuality !== undefined) review.foodQuality = updates.foodQuality;
    if (updates.taste !== undefined) review.taste = updates.taste;
    if (updates.portionSize !== undefined) review.portionSize = updates.portionSize;
    if (updates.service !== undefined) review.service = updates.service;
    if (updates.cleanliness !== undefined) review.cleanliness = updates.cleanliness;
    if (updates.atmosphere !== undefined) review.atmosphere = updates.atmosphere;
    if (updates.valueForMoney !== undefined) review.valueForMoney = updates.valueForMoney;
    if (updates.pricePaidBdt !== undefined) review.pricePaidBdt = updates.pricePaidBdt;
    if (updates.demoVisitStatus !== undefined) review.demoVisitStatus = updates.demoVisitStatus;
    if (updates.body !== undefined) review.body = updates.body;
    if (updates.visitDate && !Number.isNaN(Date.parse(updates.visitDate))) {
      review.visitDate = new Date(updates.visitDate);
    }

    await review.save();
    await recalculateRestaurantStats(review.restaurantId);

    res.status(200).json({ review });
  } catch (error) {
    console.error("[PATCH /api/reviews/:id] Error:", error);
    res.status(500).json({ error: "Failed to update review." });
  }
});

/**
 * DELETE /api/reviews/:id
 * Author-only soft-delete (`status: "removed"`).
 */
router.delete("/:id", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = String(req.params.id || "");
    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({ error: "Invalid review ID." });
      return;
    }

    const review = await Review.findById(id);
    if (!review || review.status === "removed") {
      res.status(404).json({ error: "Review not found." });
      return;
    }

    if (review.userId !== req.user!.id) {
      res.status(403).json({ error: "You can only delete your own reviews." });
      return;
    }

    review.status = "removed";
    await review.save();
    await recalculateRestaurantStats(review.restaurantId);

    res.status(200).json({ message: "Review deleted successfully." });
  } catch (error) {
    console.error("[DELETE /api/reviews/:id] Error:", error);
    res.status(500).json({ error: "Failed to delete review." });
  }
});

/**
 * POST /api/reviews/:id/helpful
 * Toggles the authenticated user's helpful vote on a published review.
 */
router.post("/:id/helpful", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = String(req.params.id || "");
    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({ error: "Invalid review ID." });
      return;
    }

    const review = await Review.findById(id);
    if (!review || review.status !== "published") {
      res.status(404).json({ error: "Review not found." });
      return;
    }

    const userId = req.user!.id;
    const existingIdx = review.helpfulUserIds.indexOf(userId);
    let isHelpful = false;

    if (existingIdx >= 0) {
      review.helpfulUserIds.splice(existingIdx, 1);
      isHelpful = false;
    } else {
      review.helpfulUserIds.push(userId);
      isHelpful = true;
    }

    await review.save();

    res.status(200).json({
      helpfulCount: review.helpfulUserIds.length,
      isHelpful,
    });
  } catch (error) {
    console.error("[POST /api/reviews/:id/helpful] Error:", error);
    res.status(500).json({ error: "Failed to toggle helpful vote." });
  }
});

export default router;

