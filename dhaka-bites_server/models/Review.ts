import mongoose, { Schema, type Document, type Types } from "mongoose";

export type ReviewStatus = "published" | "pending" | "hidden" | "removed";

export interface IReview extends Document {
  userId: string; // Better Auth user ID
  userName: string; // Snapshot display name for fast UI rendering
  restaurantId: Types.ObjectId;
  overallRating: number;
  foodQuality: number;
  taste: number;
  portionSize: number;
  service: number;
  cleanliness: number;
  atmosphere: number;
  valueForMoney: number;
  pricePaidBdt?: number;
  visitDate?: Date;
  body: string;
  demoVisitStatus: "unverified" | "demo_self_reported";
  helpfulUserIds: string[];
  status: ReviewStatus;
  createdAt: Date;
  updatedAt: Date;
}

const ratingField = { type: Number, required: true, min: 1, max: 5 };

const reviewSchema = new Schema<IReview>(
  {
    userId: { type: String, required: true, index: true },
    userName: { type: String, required: true, trim: true },
    restaurantId: {
      type: Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
      index: true,
    },
    overallRating: ratingField,
    foodQuality: ratingField,
    taste: ratingField,
    portionSize: ratingField,
    service: ratingField,
    cleanliness: ratingField,
    atmosphere: ratingField,
    valueForMoney: ratingField,
    pricePaidBdt: { type: Number, min: 0, max: 500000 },
    visitDate: { type: Date },
    body: { type: String, required: true, trim: true, minlength: 20, maxlength: 2000 },
    demoVisitStatus: {
      type: String,
      enum: ["unverified", "demo_self_reported"],
      default: "unverified",
    },
    helpfulUserIds: { type: [String], default: [] },
    status: {
      type: String,
      enum: ["published", "pending", "hidden", "removed"],
      default: "published",
      index: true,
    },
  },
  { timestamps: true }
);

/**
 * DATABASE-LEVEL INTEGRITY CONSTRAINT:
 * Guarantees strictly ONE active (non-removed) review per user per restaurant.
 */
reviewSchema.index(
  { userId: 1, restaurantId: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ["published", "pending", "hidden"] } },
  }
);

export const Review: mongoose.Model<IReview> =
  mongoose.models.Review ?? mongoose.model<IReview>("Review", reviewSchema);