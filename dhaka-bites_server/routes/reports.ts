import { Router, type Response } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { requireAuth, type AuthenticatedRequest } from "../middleware/authGuard.js";
import { reportLimiter } from "../middleware/rateLimiter.js";
import { ReviewReport } from "../models/ReviewReport.js";
import { sanitizePlainText } from "../lib/restaurantStats.js";

const router = Router();

const createReportSchema = z.object({
  targetType: z.enum(["review", "restaurant"]),
  reviewId: z.string().optional(),
  restaurantId: z.string().optional(),
  reason: z.enum(["spam", "offensive", "fake_suspected", "inaccurate_info", "other"]),
  details: z.string().transform(sanitizePlainText).pipe(z.string().max(500)).optional(),
});

/**
 * POST /api/reports
 */
router.post(
  "/",
  requireAuth,
  reportLimiter,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const parsed = createReportSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid report." });
        return;
      }

      const { targetType, reviewId, restaurantId, reason, details } = parsed.data;

      if (targetType === "review" && (!reviewId || !mongoose.isValidObjectId(reviewId))) {
        res.status(400).json({ error: "Valid reviewId is required when reporting a review." });
        return;
      }

      if (
        targetType === "restaurant" &&
        (!restaurantId || !mongoose.isValidObjectId(restaurantId))
      ) {
        res
          .status(400)
          .json({ error: "Valid restaurantId is required when reporting a restaurant." });
        return;
      }

      const report = await ReviewReport.create({
        reporterUserId: req.user!.id,
        targetType,
        ...(reviewId ? { reviewId: new mongoose.Types.ObjectId(reviewId) } : {}),
        ...(restaurantId ? { restaurantId: new mongoose.Types.ObjectId(restaurantId) } : {}),
        reason,
        ...(details ? { details } : {}),
        status: "pending",
      });

      res.status(201).json({
        report,
        message: "Report submitted to moderators. Thank you for helping keep Dhaka Bites accurate.",
      });
    } catch (error: unknown) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        (error as { code?: number }).code === 11000
      ) {
        res.status(409).json({ error: "You have already reported this item." });
        return;
      }
      console.error("[POST /api/reports] Error:", error);
      res.status(500).json({ error: "Failed to submit report." });
    }
  }
);

export default router;

