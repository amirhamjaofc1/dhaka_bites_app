import { Router, type NextFunction, type Request, type Response } from "express";
import mongoose, { type QueryFilter } from "mongoose";
import { z } from "zod";
import type { IRestaurant } from "../models/Restaurant.js";
import { Restaurant } from "../models/Restaurant.js";
import { Review } from "../models/Review.js";
import { ReviewReport } from "../models/ReviewReport.js";
import { SavedRestaurant } from "../models/SavedRestaurant.js";
import { requireAuth, type AuthenticatedRequest } from "../middleware/authGuard.js";
import { reviewLimiter } from "../middleware/rateLimiter.js";
import { restaurantImageUpload } from "../middleware/upload.js";
import { sanitizePlainText } from "../lib/restaurantStats.js";

const router = Router();

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

const submitRestaurantSchema = z.object({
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
  website: z.string().transform(sanitizePlainText).optional(),
  imageUrl: z.string().trim().max(500).optional(),
  amenities: z.array(z.string().transform(sanitizePlainText)).max(10).default([]),
  ownershipNote: z.string().transform(sanitizePlainText).pipe(z.string().max(500)).optional(),
});

const updateSubmissionSchema = submitRestaurantSchema.partial().extend({
  resubmitNote: z.string().transform(sanitizePlainText).pipe(z.string().max(500)).optional(),
});

/**
 * GET /api/restaurants
 * Public endpoint returning active & approved restaurants with search, filters, and sorting.
 */
router.get("/", async (req: Request, res: Response) => {
  try {
    const {
      search,
      area,
      cuisine,
      priceRange,
      minRating,
      sort = "highest_rated",
    } = req.query;

    const filter: QueryFilter<IRestaurant> = {
      isActive: true,
      approvalStatus: "approved",
    };

    if (typeof search === "string" && search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { name: { $regex: escaped, $options: "i" } },
        { area: { $regex: escaped, $options: "i" } },
        { cuisine: { $regex: escaped, $options: "i" } },
      ];
    }

    if (typeof area === "string" && area !== "all" && area.trim()) {
      filter.area = area.trim();
    }

    if (typeof cuisine === "string" && cuisine !== "all" && cuisine.trim()) {
      filter.cuisine = cuisine.trim();
    }

    if (
      priceRange === "budget" ||
      priceRange === "moderate" ||
      priceRange === "expensive"
    ) {
      filter.priceRange = priceRange;
    }

    if (typeof minRating === "string" && !Number.isNaN(Number(minRating))) {
      filter.averageRating = { $gte: Number(minRating) };
    }

    const sortMap: Record<string, Record<string, 1 | -1>> = {
      highest_rated: { averageRating: -1, reviewCount: -1 },
      most_reviewed: { reviewCount: -1, averageRating: -1 },
      newest: { createdAt: -1 },
      name: { name: 1 },
    };
    const sortQuery = sortMap[String(sort)] || sortMap.highest_rated;

    const restaurants = await Restaurant.find(filter).sort(sortQuery).lean();

    res.status(200).json({
      count: restaurants.length,
      restaurants,
    });
  } catch (error) {
    console.error("[GET /api/restaurants] Error:", error);
    res.status(500).json({ error: "Failed to fetch restaurants." });
  }
});

/**
 * POST /api/restaurants/upload-image
 * Uploads a local restaurant photo (JPG/PNG/WEBP, max 5MB).
 */
router.post(
  "/upload-image",
  requireAuth,
  (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    restaurantImageUpload.single("image")(req, res, (err: unknown) => {
      if (err) {
        const message =
          err instanceof Error ? err.message : "Invalid image upload.";
        res.status(400).json({ error: message });
        return;
      }
      next();
    });
  },
  (req: AuthenticatedRequest, res: Response) => {
    if (!req.file) {
      res.status(400).json({ error: "No image file provided." });
      return;
    }

    res.status(201).json({
      imageUrl: `/uploads/restaurants/${req.file.filename}`,
    });
  }
);

/**
 * POST /api/restaurants/submit
 * Allows any signed-in user to submit a restaurant for admin approval.
 */
router.post(
  "/submit",
  requireAuth,
  reviewLimiter,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const parsed = submitRestaurantSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: parsed.error.issues[0]?.message || "Invalid restaurant submission.",
        });
        return;
      }

      const data = parsed.data;
      const baseSlug = slugify(data.name) || "restaurant";
      const existing = await Restaurant.findOne({ slug: baseSlug }).lean();
      const slug = existing ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug;

      const restaurant = await Restaurant.create({
        name: data.name,
        slug,
        description: data.description,
        address: data.address,
        area: data.area,
        latitude: data.latitude,
        longitude: data.longitude,
        cuisine: data.cuisine,
        priceRange: data.priceRange,
        amenities: data.amenities,
        submittedByUserId: req.user!.id,
        submittedByName: req.user!.name,
        submittedByEmail: req.user!.email,
        approvalStatus: "pending",
        isActive: false,
        isSampleData: false,
        reviewThread: [
          {
            senderRole: "owner",
            senderName: req.user!.name,
            action: "submitted",
            message: "Submitted restaurant for admin verification.",
            createdAt: new Date(),
          },
        ],
        ...(data.openingHours ? { openingHours: data.openingHours } : {}),
        ...(data.phone ? { phone: data.phone } : {}),
        ...(data.website ? { website: data.website } : {}),
        ...(data.imageUrl ? { imageUrl: data.imageUrl } : {}),
        ...(data.ownershipNote ? { ownershipNote: data.ownershipNote } : {}),
      });

      res.status(201).json({
        restaurant,
        message: "Restaurant submitted and queued for administrator verification.",
      });
    } catch (error) {
      console.error("[POST /api/restaurants/submit] Error:", error);
      res.status(500).json({ error: "Failed to submit restaurant." });
    }
  }
);

/**
 * GET /api/restaurants/my-submissions
 * Registered BEFORE /:slug so Express does not treat "my-submissions" as a slug.
 */
router.get(
  "/my-submissions",
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const restaurants = await Restaurant.find({
        submittedByUserId: req.user!.id,
      })
        .sort({ updatedAt: -1 })
        .lean();

      res.status(200).json({ restaurants });
    } catch (error) {
      console.error("[GET /api/restaurants/my-submissions] Error:", error);
      res.status(500).json({ error: "Failed to load your submitted restaurants." });
    }
  }
);

/**
 * GET /api/restaurants/submission/:id
 * Full submission detail for owner or admin.
 */
router.get(
  "/submission/:id",
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = String(req.params.id || "");
      if (!mongoose.isValidObjectId(id)) {
        res.status(400).json({ error: "Invalid submission ID." });
        return;
      }

      const restaurant = await Restaurant.findById(id).lean();
      if (!restaurant) {
        res.status(404).json({ error: "Submission not found." });
        return;
      }

      const isOwner = restaurant.submittedByUserId === req.user!.id;
      const isAdmin = req.user!.role === "admin";
      if (!isOwner && !isAdmin) {
        res.status(403).json({ error: "You do not have access to view this submission." });
        return;
      }

      res.status(200).json({ restaurant });
    } catch (error) {
      console.error("[GET /api/restaurants/submission/:id] Error:", error);
      res.status(500).json({ error: "Failed to load submission details." });
    }
  }
);

/**
 * PATCH /api/restaurants/submission/:id
 * Allows the owner to edit their restaurant submission (and resubmit if needs_update/rejected).
 */
router.patch(
  "/submission/:id",
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = String(req.params.id || "");
      if (!mongoose.isValidObjectId(id)) {
        res.status(400).json({ error: "Invalid submission ID." });
        return;
      }

      const restaurant = await Restaurant.findById(id);
      if (!restaurant) {
        res.status(404).json({ error: "Submission not found." });
        return;
      }

      if (restaurant.submittedByUserId !== req.user!.id) {
        res.status(403).json({ error: "You can only edit your own restaurant submissions." });
        return;
      }

      const parsed = updateSubmissionSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid update data." });
        return;
      }

      const updates = parsed.data;
      if (updates.name !== undefined) restaurant.name = updates.name;
      if (updates.description !== undefined) restaurant.description = updates.description;
      if (updates.address !== undefined) restaurant.address = updates.address;
      if (updates.area !== undefined) restaurant.area = updates.area;
      if (updates.latitude !== undefined) restaurant.latitude = updates.latitude;
      if (updates.longitude !== undefined) restaurant.longitude = updates.longitude;
      if (updates.cuisine !== undefined) restaurant.cuisine = updates.cuisine;
      if (updates.priceRange !== undefined) restaurant.priceRange = updates.priceRange;
      if (updates.openingHours !== undefined) restaurant.openingHours = updates.openingHours;
      if (updates.phone !== undefined) restaurant.phone = updates.phone;
      if (updates.website !== undefined) restaurant.website = updates.website;
      if (updates.imageUrl !== undefined) restaurant.imageUrl = updates.imageUrl;
      if (updates.amenities !== undefined) restaurant.amenities = updates.amenities;
      if (updates.ownershipNote !== undefined) restaurant.ownershipNote = updates.ownershipNote;

      if (
        restaurant.approvalStatus === "needs_update" ||
        restaurant.approvalStatus === "rejected"
      ) {
        restaurant.approvalStatus = "pending";
        restaurant.isActive = false;
        restaurant.reviewThread.push({
          senderRole: "owner",
          senderName: req.user!.name,
          action: "resubmitted",
          message:
            updates.resubmitNote ||
            "Updated restaurant details and resubmitted for verification.",
          createdAt: new Date(),
        });
      } else if (updates.resubmitNote) {
        restaurant.reviewThread.push({
          senderRole: "owner",
          senderName: req.user!.name,
          action: "edited",
          message: updates.resubmitNote,
          createdAt: new Date(),
        });
      }

      await restaurant.save();
      res.status(200).json({ restaurant });
    } catch (error) {
      console.error("[PATCH /api/restaurants/submission/:id] Error:", error);
      res.status(500).json({ error: "Failed to update submission." });
    }
  }
);

/**
 * DELETE /api/restaurants/submission/:id
 * Allows the owner to delete their own restaurant post (plus associated reviews/reports/saves).
 */
router.delete(
  "/submission/:id",
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = String(req.params.id || "");
      if (!mongoose.isValidObjectId(id)) {
        res.status(400).json({ error: "Invalid submission ID." });
        return;
      }

      const restaurant = await Restaurant.findById(id);
      if (!restaurant) {
        res.status(404).json({ error: "Submission not found." });
        return;
      }

      if (restaurant.submittedByUserId !== req.user!.id) {
        res.status(403).json({ error: "You can only delete your own restaurant submissions." });
        return;
      }

      await Promise.all([
        Review.deleteMany({ restaurantId: restaurant._id }),
        ReviewReport.deleteMany({ restaurantId: restaurant._id }),
        SavedRestaurant.deleteMany({ restaurantId: restaurant._id }),
        restaurant.deleteOne(),
      ]);

      res.status(200).json({ message: "Restaurant submission deleted." });
    } catch (error) {
      console.error("[DELETE /api/restaurants/submission/:id] Error:", error);
      res.status(500).json({ error: "Failed to delete submission." });
    }
  }
);

/**
 * GET /api/restaurants/:slug
 * Returns approved & active restaurant details, 1-5★ distribution, 7-category averages, and paginated reviews.
 */
router.get("/:slug", async (req: Request, res: Response) => {
  try {
    const slug = String(req.params.slug || "").toLowerCase().trim();
    const restaurant = await Restaurant.findOne({
      slug,
      isActive: true,
      approvalStatus: "approved",
    }).lean();

    if (!restaurant) {
      res.status(404).json({ error: "Restaurant not found." });
      return;
    }

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(25, Math.max(1, Number(req.query.limit) || 10));
    const sortParam = String(req.query.sort || "newest");

    const sortMap: Record<string, Record<string, 1 | -1>> = {
      newest: { createdAt: -1 },
      highest: { overallRating: -1, createdAt: -1 },
      lowest: { overallRating: 1, createdAt: -1 },
    };
    const sortQuery = sortMap[sortParam] || sortMap.newest;

    const baseFilter = { restaurantId: restaurant._id, status: "published" as const };

    const [reviews, totalReviews, allPublished] = await Promise.all([
      Review.find(baseFilter)
        .sort(sortQuery)
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Review.countDocuments(baseFilter),
      Review.find(baseFilter)
        .select(
          "overallRating foodQuality taste portionSize service cleanliness atmosphere valueForMoney"
        )
        .lean(),
    ]);

    const ratingDistribution: Record<1 | 2 | 3 | 4 | 5, number> = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
    };

    const sums = {
      foodQuality: 0,
      taste: 0,
      portionSize: 0,
      service: 0,
      cleanliness: 0,
      atmosphere: 0,
      valueForMoney: 0,
    };

    for (const r of allPublished) {
      const star = Math.min(5, Math.max(1, Math.round(r.overallRating))) as 1 | 2 | 3 | 4 | 5;
      ratingDistribution[star] += 1;
      sums.foodQuality += r.foodQuality;
      sums.taste += r.taste;
      sums.portionSize += r.portionSize;
      sums.service += r.service;
      sums.cleanliness += r.cleanliness;
      sums.atmosphere += r.atmosphere;
      sums.valueForMoney += r.valueForMoney;
    }

    const count = allPublished.length;
    const categoryAverages = {
      foodQuality: count ? Number((sums.foodQuality / count).toFixed(2)) : 0,
      taste: count ? Number((sums.taste / count).toFixed(2)) : 0,
      portionSize: count ? Number((sums.portionSize / count).toFixed(2)) : 0,
      service: count ? Number((sums.service / count).toFixed(2)) : 0,
      cleanliness: count ? Number((sums.cleanliness / count).toFixed(2)) : 0,
      atmosphere: count ? Number((sums.atmosphere / count).toFixed(2)) : 0,
      valueForMoney: count ? Number((sums.valueForMoney / count).toFixed(2)) : 0,
    };

    res.status(200).json({
      restaurant,
      ratingDistribution,
      categoryAverages,
      reviews,
      pagination: {
        page,
        limit,
        totalReviews,
        totalPages: Math.max(1, Math.ceil(totalReviews / limit)),
      },
    });
  } catch (error) {
    console.error("[GET /api/restaurants/:slug] Error:", error);
    res.status(500).json({ error: "Failed to load restaurant details." });
  }
});

export default router;
