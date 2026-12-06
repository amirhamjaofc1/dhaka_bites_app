import mongoose, { Schema, type Document } from "mongoose";

/**
 * Immutable audit log recording every administrative moderation action.
 * Admins cannot silently rewrite a user's review text; every moderation action is recorded here.
 */
export interface IModerationLog extends Document {
  adminUserId: string;
  adminEmail: string;
  action: string;
  targetType: "review" | "restaurant" | "user" | "report";
  targetId: string;
  reason: string;
  createdAt: Date;
}

const moderationLogSchema = new Schema<IModerationLog>(
  {
    adminUserId: { type: String, required: true, index: true },
    adminEmail: { type: String, required: true },
    action: { type: String, required: true },
    targetType: {
      type: String,
      enum: ["review", "restaurant", "user", "report"],
      required: true,
    },
    targetId: { type: String, required: true },
    reason: { type: String, required: true, trim: true, maxlength: 500 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const ModerationLog: mongoose.Model<IModerationLog> =
  mongoose.models.ModerationLog ??
  mongoose.model<IModerationLog>("ModerationLog", moderationLogSchema);