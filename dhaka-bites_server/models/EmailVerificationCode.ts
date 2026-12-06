import mongoose, { Schema, type Document } from "mongoose";

export interface IEmailVerificationCode extends Document {
  email: string;
  purpose: "email_verify" | "password_reset";
  codeHash: string;
  attempts: number;
  maxAttempts: number;
  expiresAt: Date;
  consumedAt?: Date;
  createdAt: Date;
}

const emailVerificationCodeSchema = new Schema<IEmailVerificationCode>(
  {
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    purpose: {
      type: String,
      enum: ["email_verify", "password_reset"],
      required: true,
    },
    codeHash: { type: String, required: true },
    attempts: { type: Number, default: 0 },
    maxAttempts: { type: Number, default: 5 },
    expiresAt: { type: Date, required: true },
    consumedAt: { type: Date },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// Automatically purge expired verification codes after 1 hour
emailVerificationCodeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 3600 });

export const EmailVerificationCode: mongoose.Model<IEmailVerificationCode> =
  mongoose.models.EmailVerificationCode ??
  mongoose.model<IEmailVerificationCode>(
    "EmailVerificationCode",
    emailVerificationCodeSchema
  );
