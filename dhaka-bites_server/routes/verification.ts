import crypto from "node:crypto";
import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { getNativeDb } from "../config/db.js";
import { getAuth } from "../config/auth.js";
import { EmailVerificationCode } from "../models/EmailVerificationCode.js";
import { verificationLimiter } from "../middleware/rateLimiter.js";

const router = Router();

function hashCode(code: string): string {
  return crypto.createHash("sha256").update(code).digest("hex");
}

function generateSixDigitCode(): string {
  return crypto.randomInt(100000, 1000000).toString();
}

const emailSchema = z.object({
  email: z.string().email("Valid email address is required.").transform((e) => e.toLowerCase().trim()),
});

const verifyCodeSchema = z.object({
  email: z.string().email().transform((e) => e.toLowerCase().trim()),
  code: z.string().regex(/^\d{6}$/, "Verification code must be 6 digits."),
});

const resetPasswordSchema = z.object({
  email: z.string().email().transform((e) => e.toLowerCase().trim()),
  code: z.string().regex(/^\d{6}$/, "Reset code must be 6 digits."),
  newPassword: z.string().min(8, "Password must be at least 8 characters."),
});

/**
 * POST /api/verification/email-code/send
 * Development-only email verification code demo (no real email sent).
 */
router.post("/email-code/send", verificationLimiter, async (req: Request, res: Response) => {
  try {
    const parsed = emailSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid email." });
      return;
    }

    const { email } = parsed.data;
    const code = generateSixDigitCode();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Mark any prior unconsumed codes for this email/purpose as consumed
    await EmailVerificationCode.updateMany(
      { email, purpose: "email_verify", consumedAt: { $exists: false } },
      { $set: { consumedAt: new Date() } }
    );

    await EmailVerificationCode.create({
      email,
      purpose: "email_verify",
      codeHash: hashCode(code),
      expiresAt,
      attempts: 0,
      maxAttempts: 5,
    });

    const isDev = process.env.NODE_ENV !== "production";
    if (isDev) {
      console.log(
        `\n📧 [LOCAL DEV DEMO — NO REAL EMAIL SENT] Email verification code for ${email}: ${code} (expires in 10 min)\n`
      );
    }

    res.status(200).json({
      message: "Verification code generated (local dev demo).",
      expiresAt: expiresAt.toISOString(),
      ...(isDev ? { devDemoCode: code } : {}),
    });
  } catch (error) {
    console.error("[POST /api/verification/email-code/send] Error:", error);
    res.status(500).json({ error: "Failed to generate verification code." });
  }
});

/**
 * POST /api/verification/email-code/verify
 */
router.post("/email-code/verify", verificationLimiter, async (req: Request, res: Response) => {
  try {
    const parsed = verifyCodeSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid input." });
      return;
    }

    const { email, code } = parsed.data;
    const record = await EmailVerificationCode.findOne({
      email,
      purpose: "email_verify",
      consumedAt: { $exists: false },
    }).sort({ createdAt: -1 });

    if (!record) {
      res.status(400).json({ error: "No active verification code found. Please request a new one." });
      return;
    }

    if (record.expiresAt.getTime() < Date.now()) {
      res.status(400).json({ error: "Verification code has expired. Please request a new one." });
      return;
    }

    if (record.attempts >= record.maxAttempts) {
      res.status(429).json({ error: "Maximum verification attempts exceeded. Request a new code." });
      return;
    }

    if (record.codeHash !== hashCode(code)) {
      record.attempts += 1;
      await record.save();
      res.status(400).json({
        error: `Invalid verification code. ${record.maxAttempts - record.attempts} attempts remaining.`,
      });
      return;
    }

    record.consumedAt = new Date();
    await record.save();

    // Mark emailVerified = true in Better Auth's user collection
    const db = getNativeDb();
    await db.collection("user").updateOne(
      { email },
      { $set: { emailVerified: true, updatedAt: new Date() } }
    );

    res.status(200).json({
      verified: true,
      message: "Email verified successfully (local dev demo).",
    });
  } catch (error) {
    console.error("[POST /api/verification/email-code/verify] Error:", error);
    res.status(500).json({ error: "Failed to verify code." });
  }
});

/**
 * POST /api/verification/password-reset/send
 * Generic response to prevent email enumeration.
 */
router.post("/password-reset/send", verificationLimiter, async (req: Request, res: Response) => {
  try {
    const parsed = emailSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Please provide a valid email address." });
      return;
    }

    const { email } = parsed.data;
    const db = getNativeDb();
    const user = await db.collection("user").findOne({ email });

    const isDev = process.env.NODE_ENV !== "production";
    let devDemoCode: string | undefined;

    if (user) {
      const code = generateSixDigitCode();
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

      await EmailVerificationCode.updateMany(
        { email, purpose: "password_reset", consumedAt: { $exists: false } },
        { $set: { consumedAt: new Date() } }
      );

      await EmailVerificationCode.create({
        email,
        purpose: "password_reset",
        codeHash: hashCode(code),
        expiresAt,
        attempts: 0,
        maxAttempts: 5,
      });

      if (isDev) {
        devDemoCode = code;
        console.log(
          `\n🔑 [LOCAL DEV DEMO — NO REAL EMAIL SENT] Password reset code for ${email}: ${code} (expires in 10 min)\n`
        );
      }
    }

    res.status(200).json({
      message: "If an account with that email exists, a reset code has been generated.",
      ...(isDev && devDemoCode ? { devDemoCode } : {}),
    });
  } catch (error) {
    console.error("[POST /api/verification/password-reset/send] Error:", error);
    res.status(500).json({ error: "Failed to process password reset request." });
  }
});

/**
 * POST /api/verification/password-reset/confirm
 */
router.post("/password-reset/confirm", verificationLimiter, async (req: Request, res: Response) => {
  try {
    const parsed = resetPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid input." });
      return;
    }

    const { email, code, newPassword } = parsed.data;
    const record = await EmailVerificationCode.findOne({
      email,
      purpose: "password_reset",
      consumedAt: { $exists: false },
    }).sort({ createdAt: -1 });

    if (!record || record.expiresAt.getTime() < Date.now()) {
      res.status(400).json({ error: "Invalid or expired reset code." });
      return;
    }

    if (record.attempts >= record.maxAttempts) {
      res.status(429).json({ error: "Maximum attempts exceeded. Request a new reset code." });
      return;
    }

    if (record.codeHash !== hashCode(code)) {
      record.attempts += 1;
      await record.save();
      res.status(400).json({ error: "Invalid or expired reset code." });
      return;
    }

    const db = getNativeDb();
    const user = await db.collection("user").findOne({ email });
    if (!user) {
      res.status(400).json({ error: "Invalid or expired reset code." });
      return;
    }

    const auth = getAuth();
    const ctx = await auth.$context;
    const hashedPassword = await ctx.password.hash(newPassword);

    await db.collection("account").updateOne(
      { userId: user._id.toString(), providerId: "credential" },
      { $set: { password: hashedPassword, updatedAt: new Date() } }
    );

    record.consumedAt = new Date();
    await record.save();

    res.status(200).json({
      message: "Password updated successfully. You may now sign in.",
    });
  } catch (error) {
    console.error("[POST /api/verification/password-reset/confirm] Error:", error);
    res.status(500).json({ error: "Failed to reset password." });
  }
});

export default router;

