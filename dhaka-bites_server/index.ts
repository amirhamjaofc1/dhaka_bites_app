import path from "node:path";
import express, { type Request, type Response, type NextFunction } from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";
import { toNodeHandler } from "better-auth/node";
import { connectDB } from "./config/db.js";
import { initAuth, getAuth } from "./config/auth.js";
import { authLimiter } from "./middleware/rateLimiter.js";
import restaurantRoutes from "./routes/restaurants.js";
import verificationRoutes from "./routes/verification.js";
import qrDemoRoutes from "./routes/qrDemo.js";
import reviewRoutes from "./routes/reviews.js";
import reportRoutes from "./routes/reports.js";
import userRoutes from "./routes/users.js";
import adminRoutes from "./routes/admin.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:3000";
const LAN_CLIENT_URL = process.env.LAN_CLIENT_URL;
const allowedOrigins = LAN_CLIENT_URL ? [CLIENT_URL, LAN_CLIENT_URL] : [CLIENT_URL];

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);
app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Serve uploaded restaurant photos locally
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

// Mount Better Auth BEFORE express.json() so raw request body stream is preserved
app.all("/api/auth/*splat", authLimiter, (req: Request, res: Response, next: NextFunction) => {
  const handler = toNodeHandler(getAuth());
  handler(req, res).catch(next);
});

app.use(express.json({ limit: "1mb" }));

// Health check
app.get("/api/health", (_req: Request, res: Response) => {
  res.status(200).json({
    status: "ok",
    project: "Dhaka Bites API",
    timestamp: new Date().toISOString(),
  });
});

// Public & Application Routes
app.use("/api/restaurants", restaurantRoutes);
app.use("/api/verification", verificationRoutes);
app.use("/api/verification", qrDemoRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/users", userRoutes);
app.use("/api/admin", adminRoutes);

// Global Error Handler
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error("[Server Error]:", err.message);
  res.status(500).json({
    error: "An unexpected internal server error occurred.",
  });
});

// Start Express only after MongoDB connection and Better Auth initialization succeed
connectDB().then(() => {
  initAuth();
  app.listen(PORT, () => {
    console.log(`🚀 Dhaka Bites Express Server running at http://localhost:${PORT}`);
  });
});
