import crypto from "node:crypto";
import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { getNativeDb } from "../config/db.js";
import { VerificationSession } from "../models/VerificationSession.js";
import { verificationLimiter } from "../middleware/rateLimiter.js";

const router = Router();

function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

const createSessionSchema = z.object({
  email: z
    .string()
    .email("Valid email is required.")
    .transform((e) => e.toLowerCase().trim()),
});

const completeSessionSchema = z.object({
  demoConfirmed: z.literal(true, {
    message: "Explicit demo confirmation is required.",
  }),
});

/**
 * POST /api/verification/qr-session
 * Creates a short-lived (5-min) QR demo session storing only the SHA-256 hash of the token.
 */
router.post("/qr-session", verificationLimiter, async (req: Request, res: Response) => {
  try {
    const parsed = createSessionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid email." });
      return;
    }

    const { email } = parsed.data;
    const rawToken = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    await VerificationSession.create({
      pendingEmail: email,
      tokenHash: hashToken(rawToken),
      status: "pending",
      expiresAt,
    });

    res.status(201).json({
      token: rawToken,
      expiresAt: expiresAt.toISOString(),
    });
  } catch (error) {
    console.error("[POST /api/verification/qr-session] Error:", error);
    res.status(500).json({ error: "Failed to create QR verification session." });
  }
});

/**
 * GET /api/verification/qr-session/:token/status
 * Desktop polls this endpoint to check if the mobile demo check completed.
 */
router.get("/qr-session/:token/status", async (req: Request, res: Response) => {
  try {
    const rawToken = String(req.params.token || "");
    if (!rawToken) {
      res.status(400).json({ error: "Missing session token." });
      return;
    }

    const session = await VerificationSession.findOne({
      tokenHash: hashToken(rawToken),
    });

    if (!session) {
      res.status(404).json({ error: "Verification session not found." });
      return;
    }

    if (session.status === "pending" && session.expiresAt.getTime() < Date.now()) {
      session.status = "expired";
      await session.save();
    }

    res.status(200).json({
      status: session.status,
      expiresAt: session.expiresAt.toISOString(),
      completedAt: session.completedAt ? session.completedAt.toISOString() : null,
    });
  } catch (error) {
    console.error("[GET /api/verification/qr-session/:token/status] Error:", error);
    res.status(500).json({ error: "Failed to check QR session status." });
  }
});

/**
 * POST /api/verification/qr-session/:token/complete
 * Mobile camera page submits ONLY { demoConfirmed: true }.
 * Prevents replay and expired tokens, and NEVER accepts image/biometric data.
 */
router.post(
  "/qr-session/:token/complete",
  verificationLimiter,
  async (req: Request, res: Response) => {
    try {
      const rawToken = String(req.params.token || "");
      if (!rawToken) {
        res.status(400).json({ error: "Missing session token." });
        return;
      }

      const parsed = completeSessionSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid payload." });
        return;
      }

      const session = await VerificationSession.findOne({
        tokenHash: hashToken(rawToken),
      });

      if (!session) {
        res.status(404).json({ error: "Verification session not found." });
        return;
      }

      if (session.expiresAt.getTime() < Date.now()) {
        if (session.status === "pending") {
          session.status = "expired";
          await session.save();
        }
        res.status(410).json({ error: "QR verification session has expired." });
        return;
      }

      if (session.status !== "pending") {
        res.status(409).json({
          error: "This QR verification session has already been used.",
        });
        return;
      }

      const now = new Date();
      session.status = "completed";
      session.completedAt = now;
      await session.save();

      // Record demo timestamp on user without storing any biometric data
      const db = getNativeDb();
      await db.collection("user").updateOne(
        { email: session.pendingEmail },
        { $set: { demoFaceCheckCompletedAt: now, updatedAt: now } }
      );

      res.status(200).json({
        status: "completed",
        message: "Simulated demo check completed (no biometric data stored).",
      });
    } catch (error) {
      console.error("[POST /api/verification/qr-session/:token/complete] Error:", error);
      res.status(500).json({ error: "Failed to complete QR verification session." });
    }
  }
);

export default router;

