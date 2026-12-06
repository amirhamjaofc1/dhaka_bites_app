import mongoose from "mongoose";

/**
 * Connects Mongoose to the local MongoDB instance.
 * Also exposes the underlying native MongoDB `Db` object so Better Auth's
 * `@better-auth/mongo-adapter` can share the exact same connection in Phase 5.
 */
export async function connectDB(): Promise<void> {
  const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/dhaka_bites";

  // Prevent duplicate connections during `tsx watch` hot-reloads
  if (mongoose.connection.readyState >= 1) {
    return;
  }

  try {
    await mongoose.connect(uri, {
      autoIndex: process.env.NODE_ENV !== "production",
    });
    console.log(`✅ Connected to MongoDB: ${mongoose.connection.name}`);
  } catch (error) {
    console.error("❌ MongoDB connection failed:", error);
    process.exit(1);
  }
}

/**
 * Returns the native MongoDB Db instance from the active Mongoose connection.
 * Used by Better Auth's mongoAdapter in Phase 5.
 */
export function getNativeDb() {
  const db = mongoose.connection.db;
  if (!db) {
    throw new Error("MongoDB native Db is not initialized. Call connectDB() first.");
  }
  return db;
}