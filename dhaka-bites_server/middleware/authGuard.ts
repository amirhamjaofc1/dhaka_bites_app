import type { Request, Response, NextFunction } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { getAuth } from "../config/auth.js";

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  role: string;
  status: string;
  emailVerified: boolean;
  demoFaceCheckCompletedAt?: Date | null;
  createdAt: Date;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

/**
 * Blocks unauthenticated requests (401) and suspended accounts (403).
 */
export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const auth = getAuth();
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session || !session.user) {
      res.status(401).json({ error: "Authentication required." });
      return;
    }

    const rawUser = session.user as unknown as Record<string, unknown>;
    const status = typeof rawUser.status === "string" ? rawUser.status : "active";

    if (status === "suspended") {
      res.status(403).json({
        error: "Your account has been suspended by an administrator.",
      });
      return;
    }

    req.user = {
      id: session.user.id,
      email: session.user.email,
      name: session.user.name,
      role: typeof rawUser.role === "string" ? rawUser.role : "user",
      status,
      emailVerified: Boolean(session.user.emailVerified),
      demoFaceCheckCompletedAt:
        rawUser.demoFaceCheckCompletedAt instanceof Date
          ? rawUser.demoFaceCheckCompletedAt
          : typeof rawUser.demoFaceCheckCompletedAt === "string"
            ? new Date(rawUser.demoFaceCheckCompletedAt)
            : null,
      createdAt: session.user.createdAt,
    };

    next();
  } catch (error) {
    console.error("[requireAuth] Error:", error);
    res.status(401).json({ error: "Invalid or expired session." });
  }
}

/**
 * Ensures the authenticated user has admin privileges (403 otherwise).
 * Must be used after `requireAuth`.
 */
export function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.user) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }

  if (req.user.role !== "admin") {
    res.status(403).json({ error: "Administrator access required." });
    return;
  }

  next();
}

