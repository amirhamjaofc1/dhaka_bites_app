import { Router, type Response } from "express";
import mongoose from "mongoose";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { getNativeDb } from "../config/db.js";
import {
  requireAuth,
  requireAdmin,
  type AuthenticatedRequest,
} from "../middleware/authGuard.js";
import { Restaurant } from "../models/Restaurant.js";
import { Review } from "../models/Review.js";
import { ReviewReport } from "../models/ReviewReport.js";
import { ModerationLog } from "../models/ModerationLog.js";
import { recalculateRestaurantStats, sanitizePlainText } from "../lib/restaurantStats.js";

const router = Router();

// Protect ALL admin routes
router.use(requireAuth, requireAdmin);

async function writeAuditLog(
  req: AuthenticatedRequest,
  action: string,
  targetType: "review" | "restaurant" | "user" | "report",
  targetId: string,
  reason: string
) {
  await ModerationLog.create({
    adminUserId: req.user!.id,
    adminEmail: req.user!.email,
    action,
    targetType,
    targetId,
    reason: sanitizePlainText(reason) || "Administrative action",
  });
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

const createRestaurantSchema = z.object({
  name: z.string().transform(sanitizePlainText).pipe(z.string().min(2).max(120)),
  description: z.string().transform(sanitizePlainText).pipe(z.string().min(10).max(1000)),
  address: z.string().transform(sanitizePlainText).pipe(z.string().min(5).max(250)),
  area: z.string().transform(sanitizePlainText).pipe(z.string().min(2).max(80)),
  latitude: z.number().min(23.5).max(24.1),
  longitude: z.number().min(90.1).max(90.7),
  cuisine: z.string().transform(sanitizePlainText).pipe(z.string().min(2).max(80)),
  priceRange: z.enum(["budget", "moderate", "expensive"]),
  openingHours: z.string().transform(sanitizePlainText).optional(),
  phone: z.string().transform(sanitizePlainText).optional(),
  isSampleData: z.boolean().default(false),
});

const updateRestaurantSchema = createRestaurantSchema.partial().extend({
  isActive: z.boolean().optional(),
});

/**
 * GET /api/admin/overview
 */
router.get("/overview", async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const db = getNativeDb();
    const [
      totalRestaurants,
      activeRestaurants,
      pendingApprovals,
      totalUsers,
      publishedReviews,
      hiddenReviews,
      pendingReports,
    ] = await Promise.all([
      Restaurant.countDocuments(),
      Restaurant.countDocuments({ isActive: true, approvalStatus: "approved" }),
      Restaurant.countDocuments({ approvalStatus: "pending" }),
      db.collection("user").countDocuments(),
      Review.countDocuments({ status: "published" }),
      Review.countDocuments({ status: "hidden" }),
      ReviewReport.countDocuments({ status: "pending" }),
    ]);

    res.status(200).json({
      totalRestaurants,
      activeRestaurants,
      pendingApprovals,
      totalUsers,
      publishedReviews,
      hiddenReviews,
      pendingReports,
    });
  } catch (error) {
    console.error("[GET /api/admin/overview] Error:", error);
    res.status(500).json({ error: "Failed to load overview metrics." });
  }
});

/**
 * GET /api/admin/submissions
 * Returns owner-submitted restaurants filterable by approvalStatus.
 */
router.get("/submissions", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const statusParam = String(req.query.status || "all");
    const filter: Record<string, unknown> = {
      submittedByUserId: { $exists: true, $ne: "" },
    };

    if (
      statusParam === "pending" ||
      statusParam === "needs_update" ||
      statusParam === "rejected" ||
      statusParam === "approved"
    ) {
      filter.approvalStatus = statusParam;
    }

    const restaurants = await Restaurant.find(filter).sort({ updatedAt: -1 }).lean();
    res.status(200).json({ restaurants });
  } catch (error) {
    console.error("[GET /api/admin/submissions] Error:", error);
    res.status(500).json({ error: "Failed to load restaurant submissions." });
  }
});

/**
 * PATCH /api/admin/submissions/:id/review
 * 3-Way Admin Decision: "approve" | "request_update" | "reject".
 */
router.patch("/submissions/:id/review", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = String(req.params.id || "");
    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({ error: "Invalid submission ID." });
      return;
    }

    const schema = z.object({
      action: z.enum(["approve", "request_update", "reject"]),
      message: z.string().transform(sanitizePlainText).pipe(z.string().max(1000)).optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid review decision payload." });
      return;
    }

    const { action, message } = parsed.data;
    if ((action === "request_update" || action === "reject") && (!message || message.length < 3)) {
      res.status(400).json({
        error: "A message explaining the required update or rejection reason is required.",
      });
      return;
    }

    const restaurant = await Restaurant.findById(id);
    if (!restaurant) {
      res.status(404).json({ error: "Restaurant submission not found." });
      return;
    }

    const now = new Date();
    const adminName = req.user!.name || req.user!.email;

    if (action === "approve") {
      restaurant.approvalStatus = "approved";
      restaurant.isActive = true;
      if (message) {
        restaurant.adminFeedback = message;
      } else {
        restaurant.set("adminFeedback", undefined);
      }
      restaurant.set("rejectionReason", undefined);
      restaurant.reviewThread.push({
        senderRole: "admin",
        senderName: adminName,
        action: "approved",
        message: message || "Approved and published live on Dhaka Bites.",
        createdAt: now,
      });

      await restaurant.save();
      await writeAuditLog(
        req,
        "APPROVE_RESTAURANT",
        "restaurant",
        restaurant._id.toString(),
        message || `Approved restaurant: ${restaurant.name}`
      );
    } else if (action === "request_update") {
      restaurant.approvalStatus = "needs_update";
      restaurant.isActive = false;
      restaurant.adminFeedback = message!;
      restaurant.reviewThread.push({
        senderRole: "admin",
        senderName: adminName,
        action: "requested_update",
        message: message!,
        createdAt: now,
      });

      await restaurant.save();
      await writeAuditLog(
        req,
        "REQUEST_RESTAURANT_UPDATE",
        "restaurant",
        restaurant._id.toString(),
        message!
      );
    } else {
      restaurant.approvalStatus = "rejected";
      restaurant.isActive = false;
      restaurant.adminFeedback = message!;
      restaurant.rejectionReason = message!;
      restaurant.reviewThread.push({
        senderRole: "admin",
        senderName: adminName,
        action: "rejected",
        message: message!,
        createdAt: now,
      });

      await restaurant.save();
      await writeAuditLog(
        req,
        "REJECT_RESTAURANT",
        "restaurant",
        restaurant._id.toString(),
        message!
      );
    }

    res.status(200).json({ restaurant });
  } catch (error) {
    console.error("[PATCH /api/admin/submissions/:id/review] Error:", error);
    res.status(500).json({ error: "Failed to submit admin review decision." });
  }
});

/**
 * GET /api/admin/restaurants/pending
 * Lists all pending owner/community restaurant submissions.
 */
router.get("/restaurants/pending", async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const restaurants = await Restaurant.find({ approvalStatus: "pending" })
      .sort({ createdAt: -1 })
      .lean();
    res.status(200).json({ restaurants });
  } catch (error) {
    console.error("[GET /api/admin/restaurants/pending] Error:", error);
    res.status(500).json({ error: "Failed to load pending restaurant submissions." });
  }
});

/**
 * PATCH /api/admin/restaurants/:id/approval
 * Approves (publishes) or rejects (with reason) a pending restaurant submission.
 */
router.patch("/restaurants/:id/approval", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = String(req.params.id || "");
    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({ error: "Invalid restaurant ID." });
      return;
    }

    const schema = z.object({
      action: z.enum(["approve", "reject"]),
      reason: z.string().transform(sanitizePlainText).pipe(z.string().max(500)).optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid approval payload." });
      return;
    }

    const { action, reason } = parsed.data;
    if (action === "reject" && (!reason || reason.length < 3)) {
      res.status(400).json({ error: "A rejection reason (min 3 characters) is required." });
      return;
    }

    const update =
      action === "approve"
        ? {
            $set: { approvalStatus: "approved", isActive: true },
            $unset: { rejectionReason: "" },
          }
        : {
            $set: {
              approvalStatus: "rejected",
              isActive: false,
              rejectionReason: reason,
            },
          };

    const restaurant = await Restaurant.findByIdAndUpdate(id, update, { new: true });
    if (!restaurant) {
      res.status(404).json({ error: "Restaurant submission not found." });
      return;
    }

    await writeAuditLog(
      req,
      action === "approve" ? "APPROVE_RESTAURANT" : "REJECT_RESTAURANT",
      "restaurant",
      restaurant._id.toString(),
      action === "approve"
        ? `Approved and published restaurant: ${restaurant.name}`
        : reason!
    );

    res.status(200).json({ restaurant });
  } catch (error) {
    console.error("[PATCH /api/admin/restaurants/:id/approval] Error:", error);
    res.status(500).json({ error: "Failed to update restaurant approval status." });
  }
});

/**
 * GET /api/admin/restaurants
 */
router.get("/restaurants", async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const restaurants = await Restaurant.find().sort({ createdAt: -1 }).lean();
    res.status(200).json({ restaurants });
  } catch (error) {
    console.error("[GET /api/admin/restaurants] Error:", error);
    res.status(500).json({ error: "Failed to load restaurants." });
  }
});

/**
 * POST /api/admin/restaurants
 */
router.post("/restaurants", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const parsed = createRestaurantSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid restaurant data." });
      return;
    }

    const data = parsed.data;
    const baseSlug = slugify(data.name);
    const existing = await Restaurant.findOne({ slug: baseSlug }).lean();
    const slug = existing ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug;

    const restaurant = await Restaurant.create({
      name: data.name,
      description: data.description,
      address: data.address,
      area: data.area,
      latitude: data.latitude,
      longitude: data.longitude,
      cuisine: data.cuisine,
      priceRange: data.priceRange,
      isSampleData: data.isSampleData,
      slug,
      isActive: true,
      ...(data.openingHours !== undefined ? { openingHours: data.openingHours } : {}),
      ...(data.phone !== undefined ? { phone: data.phone } : {}),
    });

    await writeAuditLog(
      req,
      "create_restaurant",
      "restaurant",
      restaurant._id.toString(),
      `Created restaurant: ${restaurant.name}`
    );

    res.status(201).json({ restaurant });
  } catch (error) {
    console.error("[POST /api/admin/restaurants] Error:", error);
    res.status(500).json({ error: "Failed to create restaurant." });
  }
});

/**
 * PATCH /api/admin/restaurants/:id
 */
router.patch("/restaurants/:id", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = String(req.params.id || "");
    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({ error: "Invalid restaurant ID." });
      return;
    }

    const parsed = updateRestaurantSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid update." });
      return;
    }

    const cleanUpdates = Object.fromEntries(
      Object.entries(parsed.data).filter(([, value]) => value !== undefined)
    );

    const restaurant = await Restaurant.findByIdAndUpdate(
      id,
      { $set: cleanUpdates },
      { new: true }
    );

    if (!restaurant) {
      res.status(404).json({ error: "Restaurant not found." });
      return;
    }

    await writeAuditLog(
      req,
      "update_restaurant",
      "restaurant",
      restaurant._id.toString(),
      `Updated restaurant (${Object.keys(parsed.data).join(", ")})`
    );

    res.status(200).json({ restaurant });
  } catch (error) {
    console.error("[PATCH /api/admin/restaurants/:id] Error:", error);
    res.status(500).json({ error: "Failed to update restaurant." });
  }
});

/**
 * DELETE /api/admin/restaurants/:id
 */
router.delete("/restaurants/:id", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = String(req.params.id || "");
    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({ error: "Invalid restaurant ID." });
      return;
    }

    const restaurant = await Restaurant.findByIdAndDelete(id);
    if (!restaurant) {
      res.status(404).json({ error: "Restaurant not found." });
      return;
    }

    await writeAuditLog(
      req,
      "delete_restaurant",
      "restaurant",
      id,
      `Deleted restaurant: ${restaurant.name}`
    );

    res.status(200).json({ message: "Restaurant deleted." });
  } catch (error) {
    console.error("[DELETE /api/admin/restaurants/:id] Error:", error);
    res.status(500).json({ error: "Failed to delete restaurant." });
  }
});

/**
 * GET /api/admin/reviews
 */
router.get("/reviews", async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const reviews = await Review.find()
      .populate("restaurantId", "name slug")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    res.status(200).json({ reviews });
  } catch (error) {
    console.error("[GET /api/admin/reviews] Error:", error);
    res.status(500).json({ error: "Failed to load reviews." });
  }
});

/**
 * PATCH /api/admin/reviews/:id/status
 * Admins can set status to published/hidden/removed with a mandatory reason.
 * Admins CANNOT edit review text.
 */
router.patch("/reviews/:id/status", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = String(req.params.id || "");
    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({ error: "Invalid review ID." });
      return;
    }

    const schema = z.object({
      status: z.enum(["published", "hidden", "removed"]),
      reason: z.string().transform(sanitizePlainText).pipe(z.string().min(3, "Reason is required.")),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid status update." });
      return;
    }

    const review = await Review.findById(id);
    if (!review) {
      res.status(404).json({ error: "Review not found." });
      return;
    }

    review.status = parsed.data.status;
    await review.save();
    await recalculateRestaurantStats(review.restaurantId);

    await writeAuditLog(
      req,
      `review_status_${parsed.data.status}`,
      "review",
      review._id.toString(),
      parsed.data.reason
    );

    res.status(200).json({ review });
  } catch (error) {
    console.error("[PATCH /api/admin/reviews/:id/status] Error:", error);
    res.status(500).json({ error: "Failed to moderate review." });
  }
});

/**
 * GET /api/admin/reports
 */
router.get("/reports", async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const reports = await ReviewReport.find()
      .populate("reviewId", "body userName overallRating status")
      .populate("restaurantId", "name slug")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    res.status(200).json({ reports });
  } catch (error) {
    console.error("[GET /api/admin/reports] Error:", error);
    res.status(500).json({ error: "Failed to load reports." });
  }
});

/**
 * PATCH /api/admin/reports/:id
 */
router.patch("/reports/:id", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = String(req.params.id || "");
    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({ error: "Invalid report ID." });
      return;
    }

    const schema = z.object({
      status: z.enum(["resolved", "dismissed"]),
      reason: z.string().transform(sanitizePlainText).pipe(z.string().min(3)).optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid report resolution payload." });
      return;
    }

    const report = await ReviewReport.findByIdAndUpdate(
      id,
      {
        $set: {
          status: parsed.data.status,
          resolvedByAdminId: req.user!.id,
          resolvedAt: new Date(),
        },
      },
      { new: true }
    );

    if (!report) {
      res.status(404).json({ error: "Report not found." });
      return;
    }

    await writeAuditLog(
      req,
      `report_${parsed.data.status}`,
      "report",
      report._id.toString(),
      parsed.data.reason || `Marked report as ${parsed.data.status}`
    );

    res.status(200).json({ report });
  } catch (error) {
    console.error("[PATCH /api/admin/reports/:id] Error:", error);
    res.status(500).json({ error: "Failed to update report." });
  }
});

/**
 * GET /api/admin/users
 * Never exposes password hashes or biometrics.
 */
router.get("/users", async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const db = getNativeDb();
    const users = await db
      .collection("user")
      .find(
        {},
        {
          projection: {
            _id: 1,
            id: 1,
            name: 1,
            email: 1,
            role: 1,
            status: 1,
            emailVerified: 1,
            demoFaceCheckCompletedAt: 1,
            createdAt: 1,
          },
        }
      )
      .sort({ createdAt: -1 })
      .limit(100)
      .toArray();

    res.status(200).json({ users });
  } catch (error) {
    console.error("[GET /api/admin/users] Error:", error);
    res.status(500).json({ error: "Failed to load users." });
  }
});

/**
 * PATCH /api/admin/users/:id/status
 */
router.patch("/users/:id/status", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const targetId = String(req.params.id || "");
    const schema = z.object({
      status: z.enum(["active", "suspended"]),
      reason: z.string().transform(sanitizePlainText).pipe(z.string().min(3, "Reason is required.")),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid status." });
      return;
    }

    if (targetId === req.user!.id && parsed.data.status === "suspended") {
      res.status(400).json({ error: "You cannot suspend your own admin account." });
      return;
    }

    const db = getNativeDb();
    const filter = ObjectId.isValid(targetId)
      ? { $or: [{ _id: new ObjectId(targetId) }, { id: targetId }] }
      : { id: targetId };

    const result = await db.collection("user").findOneAndUpdate(
      filter,
      { $set: { status: parsed.data.status, updatedAt: new Date() } },
      { returnDocument: "after", projection: { name: 1, email: 1, role: 1, status: 1 } }
    );

    if (!result) {
      res.status(404).json({ error: "User not found." });
      return;
    }

    await writeAuditLog(
      req,
      `user_status_${parsed.data.status}`,
      "user",
      targetId,
      parsed.data.reason
    );

    res.status(200).json({ user: result });
  } catch (error) {
    console.error("[PATCH /api/admin/users/:id/status] Error:", error);
    res.status(500).json({ error: "Failed to update user status." });
  }
});

/**
 * GET /api/admin/logs
 */
router.get("/logs", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));

    const [logs, total] = await Promise.all([
      ModerationLog.find()
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      ModerationLog.countDocuments(),
    ]);

    res.status(200).json({
      logs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    console.error("[GET /api/admin/logs] Error:", error);
    res.status(500).json({ error: "Failed to load audit logs." });
  }
});

export default router;
