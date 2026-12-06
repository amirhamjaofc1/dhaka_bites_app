import { Router, type Response } from "express";
import mongoose from "mongoose";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { getNativeDb } from "../config/db.js";
import { requireAuth, type AuthenticatedRequest } from "../middleware/authGuard.js";
import { Review } from "../models/Review.js";
import { Restaurant } from "../models/Restaurant.js";
import { SavedRestaurant } from "../models/SavedRestaurant.js";
import { sanitizePlainText } from "../lib/restaurantStats.js";

const router = Router();

const updateProfileSchema = z.object({
  name: z
    .string()
    .transform(sanitizePlainText)
    .pipe(z.string().min(2, "Name must be at least 2 characters.").max(80)),
});

/**
 * GET /api/users/me/reviews
 * Returns the authenticated user's review history populated with restaurant name/slug.
 */
router.get("/me/reviews", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const reviews = await Review.find({
      userId: req.user!.id,
      status: { $ne: "removed" },
    })
      .populate("restaurantId", "name slug area")
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({ reviews });
  } catch (error) {
    console.error("[GET /api/users/me/reviews] Error:", error);
    res.status(500).json({ error: "Failed to load your reviews." });
  }
});

/**
 * PATCH /api/users/me
 * Updates the authenticated user's display name.
 */
router.patch("/me", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid name." });
      return;
    }

    const { name } = parsed.data;
    const db = getNativeDb();
    const userId = req.user!.id;

    const filter = ObjectId.isValid(userId)
      ? { $or: [{ _id: new ObjectId(userId) }, { id: userId }] }
      : { id: userId };

    await db.collection("user").updateOne(filter, {
      $set: { name, updatedAt: new Date() },
    });

    await Review.updateMany({ userId }, { $set: { userName: name } });

    res.status(200).json({ name, message: "Profile updated successfully." });
  } catch (error) {
    console.error("[PATCH /api/users/me] Error:", error);
    res.status(500).json({ error: "Failed to update profile." });
  }
});

/**
 * GET /api/users/me/saved
 * Returns the authenticated user's saved/bookmarked restaurants.
 */
router.get("/me/saved", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const savedDocs = await SavedRestaurant.find({ userId: req.user!.id })
      .populate({
        path: "restaurantId",
        match: { isActive: true, approvalStatus: "approved" },
      })
      .sort({ createdAt: -1 })
      .lean();

    const restaurants = savedDocs
      .map((doc) => doc.restaurantId)
      .filter((r) => Boolean(r));

    res.status(200).json({ restaurants });
  } catch (error) {
    console.error("[GET /api/users/me/saved] Error:", error);
    res.status(500).json({ error: "Failed to load saved restaurants." });
  }
});

/**
 * POST /api/users/me/saved/:restaurantId
 * Toggles a restaurant in the authenticated user's saved wishlist.
 */
router.post(
  "/me/saved/:restaurantId",
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const restaurantId = String(req.params.restaurantId || "");
      if (!mongoose.isValidObjectId(restaurantId)) {
        res.status(400).json({ error: "Invalid restaurant ID." });
        return;
      }

      const restaurant = await Restaurant.findOne({
        _id: restaurantId,
        isActive: true,
        approvalStatus: "approved",
      }).lean();

      if (!restaurant) {
        res.status(404).json({ error: "Restaurant not found." });
        return;
      }

      const existing = await SavedRestaurant.findOne({
        userId: req.user!.id,
        restaurantId,
      });

      if (existing) {
        await existing.deleteOne();
        res.status(200).json({ saved: false });
        return;
      }

      await SavedRestaurant.create({
        userId: req.user!.id,
        restaurantId: new mongoose.Types.ObjectId(restaurantId),
      });

      res.status(200).json({ saved: true });
    } catch (error) {
      console.error("[POST /api/users/me/saved/:restaurantId] Error:", error);
      res.status(500).json({ error: "Failed to toggle saved restaurant." });
    }
  }
);

export default router;
