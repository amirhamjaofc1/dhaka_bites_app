import mongoose, { Schema, type Document } from "mongoose";

export type PriceRange = "budget" | "moderate" | "expensive";
export type ApprovalStatus = "approved" | "pending" | "needs_update" | "rejected";

export interface IReviewThreadEntry {
  senderRole: "admin" | "owner";
  senderName: string;
  action: string;
  message: string;
  createdAt: Date;
}

export interface IRestaurant extends Document {
  name: string;
  slug: string;
  description: string;
  address: string;
  area: string;
  latitude: number;
  longitude: number;
  cuisine: string;
  priceRange: PriceRange;
  imageUrl?: string;
  phone?: string;
  website?: string;
  openingHours?: string;
  amenities: string[];
  submittedByUserId?: string;
  submittedByName?: string;
  submittedByEmail?: string;
  approvalStatus: ApprovalStatus;
  rejectionReason?: string;
  adminFeedback?: string;
  reviewThread: IReviewThreadEntry[];
  ownershipNote?: string;
  isSampleData: boolean;
  isActive: boolean;
  averageRating: number;
  reviewCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const reviewThreadSchema = new Schema<IReviewThreadEntry>(
  {
    senderRole: { type: String, enum: ["admin", "owner"], required: true },
    senderName: { type: String, required: true, trim: true },
    action: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true, maxlength: 1000 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const restaurantSchema = new Schema<IRestaurant>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, required: true, trim: true, maxlength: 1000 },
    address: { type: String, required: true, trim: true, maxlength: 250 },
    area: { type: String, required: true, trim: true, index: true },
    latitude: { type: Number, required: true, min: 23.5, max: 24.1 }, // Dhaka lat bounds
    longitude: { type: Number, required: true, min: 90.1, max: 90.7 }, // Dhaka lng bounds
    cuisine: { type: String, required: true, trim: true, index: true },
    priceRange: {
      type: String,
      enum: ["budget", "moderate", "expensive"],
      required: true,
      index: true,
    },
    imageUrl: { type: String, trim: true },
    phone: { type: String, trim: true },
    website: { type: String, trim: true },
    openingHours: { type: String, trim: true },
    amenities: { type: [String], default: [] },
    submittedByUserId: { type: String, index: true },
    submittedByName: { type: String, trim: true },
    submittedByEmail: { type: String, trim: true, lowercase: true },
    approvalStatus: {
      type: String,
      enum: ["approved", "pending", "needs_update", "rejected"],
      default: "approved",
      index: true,
    },
    rejectionReason: { type: String, trim: true, maxlength: 500 },
    adminFeedback: { type: String, trim: true, maxlength: 1000 },
    reviewThread: { type: [reviewThreadSchema], default: [] },
    ownershipNote: { type: String, trim: true, maxlength: 500 },
    isSampleData: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true, index: true },
    averageRating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

// Text index for fast search across restaurant name, area, and cuisine
restaurantSchema.index({ name: "text", area: "text", cuisine: "text" });

export const Restaurant: mongoose.Model<IRestaurant> =
  mongoose.models.Restaurant ?? mongoose.model<IRestaurant>("Restaurant", restaurantSchema);
