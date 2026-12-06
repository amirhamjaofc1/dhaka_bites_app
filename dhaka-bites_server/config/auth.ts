import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { getNativeDb } from "./db.js";

function createAuthInstance() {
  const clientUrl = process.env.CLIENT_URL || "http://localhost:3000";
  const lanClientUrl = process.env.LAN_CLIENT_URL;
  const trustedOrigins = lanClientUrl ? [clientUrl, lanClientUrl] : [clientUrl];
  const isHttps = (process.env.BETTER_AUTH_URL || "").startsWith("https://");

  return betterAuth({
    database: mongodbAdapter(getNativeDb(), {
      transaction: false, // Safe for standalone MongoDB without replica set
    }),
    baseURL: process.env.BETTER_AUTH_URL || "http://localhost:5000",
    secret:
      process.env.BETTER_AUTH_SECRET ||
      "dev_only_fallback_secret_change_in_production_32chars",
    trustedOrigins,
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
    },
    user: {
      additionalFields: {
        role: {
          type: "string",
          defaultValue: "user",
          input: false,
        },
        status: {
          type: "string",
          defaultValue: "active",
          input: false,
        },
        demoFaceCheckCompletedAt: {
          type: "date",
          required: false,
          input: false,
        },
      },
    },
    advanced: {
      defaultCookieAttributes: {
        httpOnly: true,
        sameSite: isHttps ? "none" : "lax",
        secure: isHttps,
      },
    },
  });
}

export type AuthInstance = ReturnType<typeof createAuthInstance>;

let authInstance: AuthInstance | null = null;

/**
 * Initializes Better Auth after MongoDB connection is established.
 */
export function initAuth(): AuthInstance {
  if (!authInstance) {
    authInstance = createAuthInstance();
  }
  return authInstance;
}

/**
 * Returns the active Better Auth instance.
 */
export function getAuth(): AuthInstance {
  if (!authInstance) {
    throw new Error(
      "Better Auth is not initialized. Call initAuth() after connectDB()."
    );
  }
  return authInstance;
}