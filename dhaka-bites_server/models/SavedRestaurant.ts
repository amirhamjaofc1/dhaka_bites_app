import mongoose, { Schema, type Document, type Types } from "mongoose";

export interface ISavedRestaurant extends Document {
  userId: string;
  restaurantId: Types.ObjectId;
  createdAt: Date;
}

const savedRestaurantSchema = new Schema<ISavedRestaurant>(
  {
    userId: { type: String, required: true, index: true },
    restaurantId: {
      type: Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
      index: true,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

savedRestaurantSchema.index({ userId: 1, restaurantId: 1 }, { unique: true });

export const SavedRestaurant: mongoose.Model<ISavedRestaurant> =
  mongoose.models.SavedRestaurant ??
  mongoose.model<ISavedRestaurant>("SavedRestaurant", savedRestaurantSchema);

