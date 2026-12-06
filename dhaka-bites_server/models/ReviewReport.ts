import mongoose, { Schema, type Document, type Types } from "mongoose";

export interface IReviewReport extends Document {
  reporterUserId: string;
  targetType: "review" | "restaurant";
  reviewId?: Types.ObjectId;
  restaurantId?: Types.ObjectId;
  reason: "spam" | "offensive" | "fake_suspected" | "inaccurate_info" | "other";
  details?: string;
  status: "pending" | "resolved" | "dismissed";
  resolvedByAdminId?: string;
  resolvedAt?: Date;
  createdAt: Date;
}

const reviewReportSchema = new Schema<IReviewReport>(
  {
    reporterUserId: { type: String, required: true, index: true },
    targetType: { type: String, enum: ["review", "restaurant"], required: true },
    reviewId: { type: Schema.Types.ObjectId, ref: "Review" },
    restaurantId: { type: Schema.Types.ObjectId, ref: "Restaurant" },
    reason: {
      type: String,
      enum: ["spam", "offensive", "fake_suspected", "inaccurate_info", "other"],
      required: true,
    },
    details: { type: String, trim: true, maxlength: 500 },
    status: {
      type: String,
      enum: ["pending", "resolved", "dismissed"],
      default: "pending",
      index: true,
    },
    resolvedByAdminId: { type: String },
    resolvedAt: { type: Date },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// Prevent the same user from submitting duplicate reports for the same review
reviewReportSchema.index(
  { reporterUserId: 1, reviewId: 1 },
  { unique: true, sparse: true }
);

export const ReviewReport: mongoose.Model<IReviewReport> =
  mongoose.models.ReviewReport ??
  mongoose.model<IReviewReport>("ReviewReport", reviewReportSchema);