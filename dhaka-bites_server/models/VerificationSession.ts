import mongoose, { Schema, type Document } from "mongoose";

/**
 * Stores short-lived, one-time QR mobile camera demo sessions.
 * PRIVACY & SECURITY:
 * - Stores ONLY a SHA-256 hash of the temporary token (`tokenHash`).
 * - NEVER stores face images, video frames, or biometric templates.
 */
export interface IVerificationSession extends Document {
  pendingEmail: string;
  tokenHash: string;
  status: "pending" | "completed" | "expired" | "consumed";
  expiresAt: Date;
  completedAt?: Date;
  createdAt: Date;
}

const verificationSessionSchema = new Schema<IVerificationSession>(
  {
    pendingEmail: { type: String, required: true, lowercase: true, trim: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    status: {
      type: String,
      enum: ["pending", "completed", "expired", "consumed"],
      default: "pending",
    },
    expiresAt: { type: Date, required: true },
    completedAt: { type: Date },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// MongoDB TTL Index: Automatically cleans up expired sessions after 1 hour
verificationSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 3600 });

export const VerificationSession: mongoose.Model<IVerificationSession> =
  mongoose.models.VerificationSession ??
  mongoose.model<IVerificationSession>("VerificationSession", verificationSessionSchema);