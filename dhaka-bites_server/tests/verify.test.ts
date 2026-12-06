import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import express from "express";
import mongoose from "mongoose";
import { toNodeHandler } from "better-auth/node";
import { connectDB, getNativeDb } from "../config/db.js";
import { initAuth, getAuth } from "../config/auth.js";
import restaurantRoutes from "../routes/restaurants.js";
import reviewRoutes from "../routes/reviews.js";
import reportRoutes from "../routes/reports.js";
import adminRoutes from "../routes/admin.js";
import verificationRoutes from "../routes/verification.js";
import qrDemoRoutes from "../routes/qrDemo.js";
import userRoutes from "../routes/users.js";
import { Restaurant } from "../models/Restaurant.js";
import { Review } from "../models/Review.js";
import { ReviewReport } from "../models/ReviewReport.js";
import { ModerationLog } from "../models/ModerationLog.js";
import { SavedRestaurant } from "../models/SavedRestaurant.js";
import { VerificationSession } from "../models/VerificationSession.js";
import { EmailVerificationCode } from "../models/EmailVerificationCode.js";

dotenv.config();

let server: http.Server;
let baseUrl = "";
let testRestaurantId = "";
let testRestaurantSlug = "";
let userCookie = "";
let adminCookie = "";
const testEmail = `verify_test_${Date.now()}@dhakabites.local`;
const adminEmail = `verify_admin_${Date.now()}@dhakabites.local`;
const testPassword = "TestPassword123!";
const originHeader = process.env.CLIENT_URL || "http://localhost:3000";

describe("Dhaka Bites End-to-End QA & Security Verification", () => {
  before(async () => {
    await connectDB();
    initAuth();

    const app = express();
    app.all("/api/auth/*splat", (req, res, next) => {
      toNodeHandler(getAuth())(req, res).catch(next);
    });
    app.use(express.json());
    app.use("/api/restaurants", restaurantRoutes);
    app.use("/api/reviews", reviewRoutes);
    app.use("/api/reports", reportRoutes);
    app.use("/api/admin", adminRoutes);
    app.use("/api/verification", verificationRoutes);
    app.use("/api/verification", qrDemoRoutes);
    app.use("/api/users", userRoutes);

    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const addr = server.address();
        if (addr && typeof addr === "object") {
          baseUrl = `http://127.0.0.1:${addr.port}`;
        }
        resolve();
      });
    });

    // Ensure at least one active Dhanmondi restaurant exists for testing
    let rest = await Restaurant.findOne({ isActive: true, area: "Dhanmondi" });
    if (!rest) {
      rest = await Restaurant.create({
        name: "Test Dhanmondi Kitchen",
        slug: `test-dhanmondi-${Date.now()}`,
        description: "Temporary test restaurant for integration verification.",
        address: "Road 27, Dhanmondi, Dhaka",
        area: "Dhanmondi",
        latitude: 23.7538,
        longitude: 90.3769,
        cuisine: "Traditional Bengali",
        priceRange: "budget",
        isSampleData: false,
        isActive: true,
      });
    }
    testRestaurantId = rest._id.toString();
    testRestaurantSlug = rest.slug;

    // Sign up regular test user
    const signUpRes = await fetch(`${baseUrl}/api/auth/sign-up/email`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: originHeader },
      body: JSON.stringify({
        name: "Test Reviewer",
        email: testEmail,
        password: testPassword,
      }),
    });
    assert.equal(signUpRes.status, 200, "Test user sign-up should succeed");
    userCookie = (signUpRes.headers.get("set-cookie") || "").split(";")[0] || "";
    assert.ok(userCookie);

    // Sign up & promote temporary admin test user
    const adminSignUp = await fetch(`${baseUrl}/api/auth/sign-up/email`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: originHeader },
      body: JSON.stringify({
        name: "Test Admin",
        email: adminEmail,
        password: testPassword,
      }),
    });
    assert.equal(adminSignUp.status, 200);
    adminCookie = (adminSignUp.headers.get("set-cookie") || "").split(";")[0] || "";

    const db = getNativeDb();
    await db
      .collection("user")
      .updateOne({ email: adminEmail }, { $set: { role: "admin" } });
  });

  after(async () => {
    const db = getNativeDb();
    await Review.deleteMany({ body: /QA integration test review/ });
    await ReviewReport.deleteMany({ details: /QA test report/ });
    await SavedRestaurant.deleteMany({ restaurantId: new mongoose.Types.ObjectId(testRestaurantId) });
    await Restaurant.deleteMany({ name: "QA Submitted Dhanmondi Bistro" });
    await ModerationLog.deleteMany({ adminEmail });
    await VerificationSession.deleteMany({ pendingEmail: testEmail });
    await EmailVerificationCode.deleteMany({ email: testEmail });
    await db.collection("user").deleteMany({ email: { $in: [testEmail, adminEmail] } });
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await mongoose.disconnect();
  });

  it("1. Guest discovery: filters restaurants, loads details, and returns 404 for missing slug", async () => {
    const listRes = await fetch(`${baseUrl}/api/restaurants?area=Dhanmondi`);
    assert.equal(listRes.status, 200);
    const listData = (await listRes.json()) as {
      count: number;
      restaurants: Array<{ area: string }>;
    };
    assert.ok(listData.count >= 1);
    assert.ok(listData.restaurants.every((r) => r.area === "Dhanmondi"));

    const detailRes = await fetch(`${baseUrl}/api/restaurants/${testRestaurantSlug}`);
    assert.equal(detailRes.status, 200);
    const detailData = (await detailRes.json()) as {
      restaurant: { slug: string };
      categoryAverages: Record<string, number>;
    };
    assert.equal(detailData.restaurant.slug, testRestaurantSlug);
    assert.ok("foodQuality" in detailData.categoryAverages);

    const notFoundRes = await fetch(`${baseUrl}/api/restaurants/non-existent-slug-999`);
    assert.equal(notFoundRes.status, 404);
  });

  it("2. Rejects unauthenticated requests (401) on protected endpoints", async () => {
    const resReview = await fetch(`${baseUrl}/api/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ restaurantId: testRestaurantId }),
    });
    assert.equal(resReview.status, 401);

    const resReport = await fetch(`${baseUrl}/api/reports`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetType: "restaurant", restaurantId: testRestaurantId }),
    });
    assert.equal(resReport.status, 401);

    const resProfile = await fetch(`${baseUrl}/api/users/me/reviews`);
    assert.equal(resProfile.status, 401);

    const resAdmin = await fetch(`${baseUrl}/api/admin/overview`);
    assert.equal(resAdmin.status, 401);
  });

  it("3. Rejects non-admin user (403) on /api/admin/*", async () => {
    const res = await fetch(`${baseUrl}/api/admin/overview`, {
      headers: { Cookie: userCookie },
    });
    assert.equal(res.status, 403);
  });

  it("4. Full Review, Duplicate Block (409), Profile, and Report Journey", async () => {
    const payload = {
      restaurantId: testRestaurantId,
      overallRating: 5,
      foodQuality: 5,
      taste: 5,
      portionSize: 4,
      service: 4,
      cleanliness: 5,
      atmosphere: 4,
      valueForMoney: 5,
      pricePaidBdt: 450,
      body: "QA integration test review verifying creation, edit, duplicate block, and deletion.",
      demoVisitStatus: "unverified",
    };

    const createRes = await fetch(`${baseUrl}/api/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: userCookie },
      body: JSON.stringify(payload),
    });
    assert.equal(createRes.status, 201);
    const { review } = (await createRes.json()) as { review: { _id: string } };

    // Duplicate review returns 409
    const dupRes = await fetch(`${baseUrl}/api/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: userCookie },
      body: JSON.stringify(payload),
    });
    assert.equal(dupRes.status, 409);

    // Edit own review
    const patchRes = await fetch(`${baseUrl}/api/reviews/${review._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: userCookie },
      body: JSON.stringify({
        overallRating: 4,
        body: "QA integration test review updated cleanly via PATCH endpoint.",
      }),
    });
    assert.equal(patchRes.status, 200);

    // Check /api/users/me/reviews & PATCH /api/users/me
    const myRevRes = await fetch(`${baseUrl}/api/users/me/reviews`, {
      headers: { Cookie: userCookie },
    });
    assert.equal(myRevRes.status, 200);
    const myRevData = (await myRevRes.json()) as { reviews: Array<{ _id: string }> };
    assert.ok(myRevData.reviews.some((r) => r._id === review._id));

    const nameRes = await fetch(`${baseUrl}/api/users/me`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: userCookie },
      body: JSON.stringify({ name: "Updated QA Reviewer" }),
    });
    assert.equal(nameRes.status, 200);

    // Report restaurant
    const repRes = await fetch(`${baseUrl}/api/reports`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: userCookie },
      body: JSON.stringify({
        targetType: "restaurant",
        restaurantId: testRestaurantId,
        reason: "inaccurate_info",
        details: "QA test report verifying report creation.",
      }),
    });
    assert.equal(repRes.status, 201);
    const { report } = (await repRes.json()) as { report: { _id: string } };

    // Delete own review
    const delRes = await fetch(`${baseUrl}/api/reviews/${review._id}`, {
      method: "DELETE",
      headers: { Cookie: userCookie },
    });
    assert.equal(delRes.status, 200);

    // Admin resolves the test report
    const resolveRes = await fetch(`${baseUrl}/api/admin/reports/${report._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({ status: "dismissed", reason: "QA cleanup" }),
    });
    assert.equal(resolveRes.status, 200);
  });

  it("5. Email Verification Demo & QR Session (complete, replay 409, expired 410)", async () => {
    const sendRes = await fetch(`${baseUrl}/api/verification/email-code/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: testEmail }),
    });
    assert.equal(sendRes.status, 200);
    const { devDemoCode } = (await sendRes.json()) as { devDemoCode?: string };
    assert.ok(devDemoCode && /^\d{6}$/.test(devDemoCode));

    const verifyRes = await fetch(`${baseUrl}/api/verification/email-code/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: testEmail, code: devDemoCode }),
    });
    assert.equal(verifyRes.status, 200);

    const createRes = await fetch(`${baseUrl}/api/verification/qr-session`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: testEmail }),
    });
    assert.equal(createRes.status, 201);
    const { token } = (await createRes.json()) as { token: string };

    const complete1 = await fetch(`${baseUrl}/api/verification/qr-session/${token}/complete`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ demoConfirmed: true }),
    });
    assert.equal(complete1.status, 200);

    const replay = await fetch(`${baseUrl}/api/verification/qr-session/${token}/complete`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ demoConfirmed: true }),
    });
    assert.equal(replay.status, 409);

    const expiredRaw = crypto.randomBytes(32).toString("hex");
    await VerificationSession.create({
      pendingEmail: testEmail,
      tokenHash: crypto.createHash("sha256").update(expiredRaw).digest("hex"),
      status: "pending",
      expiresAt: new Date(Date.now() - 60_000),
    });

    const expiredRes = await fetch(
      `${baseUrl}/api/verification/qr-session/${expiredRaw}/complete`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demoConfirmed: true }),
      }
    );
    assert.equal(expiredRes.status, 410);
  });

  it("6. Admin Moderation: Overview, Restaurant CRUD & Audit Logs", async () => {
    const ovRes = await fetch(`${baseUrl}/api/admin/overview`, {
      headers: { Cookie: adminCookie },
    });
    assert.equal(ovRes.status, 200);

    const createRest = await fetch(`${baseUrl}/api/admin/restaurants`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({
        name: "QA Temp Admin Cafe",
        description: "Temporary admin-created cafe for QA verification.",
        address: "Road 11, Banani, Dhaka",
        area: "Banani",
        latitude: 23.7937,
        longitude: 90.4046,
        cuisine: "Cafe & Bakery",
        priceRange: "moderate",
      }),
    });
    assert.equal(createRest.status, 201);
    const { restaurant } = (await createRest.json()) as { restaurant: { _id: string } };

    const toggleRest = await fetch(`${baseUrl}/api/admin/restaurants/${restaurant._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({ isActive: false }),
    });
    assert.equal(toggleRest.status, 200);

    const delRest = await fetch(`${baseUrl}/api/admin/restaurants/${restaurant._id}`, {
      method: "DELETE",
      headers: { Cookie: adminCookie },
    });
    assert.equal(delRest.status, 200);

    const logsRes = await fetch(`${baseUrl}/api/admin/logs`, {
      headers: { Cookie: adminCookie },
    });
    assert.equal(logsRes.status, 200);
    const logsData = (await logsRes.json()) as { logs: Array<{ action: string }> };
    assert.ok(logsData.logs.some((l) => l.action === "create_restaurant"));
  });

  it("7. Full Owner Submission -> Hidden Pending -> Admin Approve -> Live -> Helpful & Bookmark", async () => {
    // 1. User submits a restaurant
    const submitRes = await fetch(`${baseUrl}/api/restaurants/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: userCookie },
      body: JSON.stringify({
        name: "QA Submitted Dhanmondi Bistro",
        description: "Community submitted bistro for end-to-end approval verification.",
        address: "Road 15, Dhanmondi, Dhaka",
        area: "Dhanmondi",
        latitude: 23.751,
        longitude: 90.375,
        cuisine: "Cafe & Bakery",
        priceRange: "moderate",
        amenities: ["AC Dining", "Student Budget"],
        ownershipNote: "Submitted for QA verification",
      }),
    });
    assert.equal(submitRes.status, 201);
    const { restaurant: submitted } = (await submitRes.json()) as {
      restaurant: { _id: string; slug: string; approvalStatus: string };
    };
    assert.equal(submitted.approvalStatus, "pending");

    // 2. Confirm it is hidden from public /api/restaurants & /:slug while pending
    const hiddenDetail = await fetch(`${baseUrl}/api/restaurants/${submitted.slug}`);
    assert.equal(hiddenDetail.status, 404);

    // 3. Confirm user sees it in /api/restaurants/my-submissions
    const mySubsRes = await fetch(`${baseUrl}/api/restaurants/my-submissions`, {
      headers: { Cookie: userCookie },
    });
    assert.equal(mySubsRes.status, 200);
    const mySubsData = (await mySubsRes.json()) as {
      restaurants: Array<{ _id: string }>;
    };
    assert.ok(mySubsData.restaurants.some((r) => r._id === submitted._id));

    // 4. Admin sees it in pending queue and approves it
    const pendRes = await fetch(`${baseUrl}/api/admin/restaurants/pending`, {
      headers: { Cookie: adminCookie },
    });
    assert.equal(pendRes.status, 200);
    const pendData = (await pendRes.json()) as { restaurants: Array<{ _id: string }> };
    assert.ok(pendData.restaurants.some((r) => r._id === submitted._id));

    const approveRes = await fetch(
      `${baseUrl}/api/admin/restaurants/${submitted._id}/approval`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Cookie: adminCookie },
        body: JSON.stringify({ action: "approve" }),
      }
    );
    assert.equal(approveRes.status, 200);

    // 5. Now it is live on public /api/restaurants/:slug
    const liveDetail = await fetch(`${baseUrl}/api/restaurants/${submitted.slug}`);
    assert.equal(liveDetail.status, 200);

    // 6. User bookmarks the restaurant & toggles off
    const saveOn = await fetch(`${baseUrl}/api/users/me/saved/${submitted._id}`, {
      method: "POST",
      headers: { Cookie: userCookie },
    });
    assert.equal(saveOn.status, 200);
    assert.equal(((await saveOn.json()) as { saved: boolean }).saved, true);

    const savedList = await fetch(`${baseUrl}/api/users/me/saved`, {
      headers: { Cookie: userCookie },
    });
    assert.equal(savedList.status, 200);
    assert.ok(
      ((await savedList.json()) as { restaurants: Array<{ _id: string }> }).restaurants.some(
        (r) => r._id === submitted._id
      )
    );

    // 7. User reviews it and toggles helpful vote
    const revRes = await fetch(`${baseUrl}/api/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: userCookie },
      body: JSON.stringify({
        restaurantId: submitted._id,
        overallRating: 5,
        foodQuality: 5,
        taste: 5,
        portionSize: 5,
        service: 5,
        cleanliness: 5,
        atmosphere: 5,
        valueForMoney: 5,
        body: "QA integration test review on newly approved community restaurant.",
      }),
    });
    assert.equal(revRes.status, 201);
    const { review } = (await revRes.json()) as { review: { _id: string } };

    const helpfulRes = await fetch(`${baseUrl}/api/reviews/${review._id}/helpful`, {
      method: "POST",
      headers: { Cookie: userCookie },
    });
    assert.equal(helpfulRes.status, 200);
    const helpfulData = (await helpfulRes.json()) as {
      helpfulCount: number;
      isHelpful: boolean;
    };
    assert.equal(helpfulData.helpfulCount, 1);
    assert.equal(helpfulData.isHelpful, true);
  });

  it("8. Image Upload, Owner Detail/Edit/Delete & 3-Way Admin Review (request_update -> resubmit -> approve)", async () => {
    // 1. Upload a tiny valid PNG via multipart/form-data
    const tinyPng = Buffer.from(
      "89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082",
      "hex"
    );
    const form = new FormData();
    form.append("image", new Blob([tinyPng], { type: "image/png" }), "test.png");

    const uploadRes = await fetch(`${baseUrl}/api/restaurants/upload-image`, {
      method: "POST",
      headers: { Cookie: userCookie },
      body: form,
    });
    assert.equal(uploadRes.status, 201);
    const { imageUrl } = (await uploadRes.json()) as { imageUrl: string };
    assert.ok(imageUrl.startsWith("/uploads/restaurants/"));

    // Clean up uploaded test file
    const uploadedPath = path.join(process.cwd(), imageUrl.replace(/^\//, ""));
    if (fs.existsSync(uploadedPath)) {
      fs.unlinkSync(uploadedPath);
    }

    // 2. Owner submits restaurant
    const submitRes = await fetch(`${baseUrl}/api/restaurants/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: userCookie },
      body: JSON.stringify({
        name: "QA 3-Way Review Kitchen",
        description: "Testing 3-way admin review, request_update, and owner resubmit.",
        address: "Road 7, Dhanmondi, Dhaka",
        area: "Dhanmondi",
        latitude: 23.752,
        longitude: 90.377,
        cuisine: "Traditional Bengali",
        priceRange: "budget",
        imageUrl,
        amenities: ["Student Budget"],
      }),
    });
    assert.equal(submitRes.status, 201);
    const { restaurant: sub } = (await submitRes.json()) as {
      restaurant: { _id: string; slug: string };
    };

    // 3. Owner views full submission detail
    const detailRes = await fetch(`${baseUrl}/api/restaurants/submission/${sub._id}`, {
      headers: { Cookie: userCookie },
    });
    assert.equal(detailRes.status, 200);

    // 4. Admin requests an update
    const reqUpdateRes = await fetch(`${baseUrl}/api/admin/submissions/${sub._id}/review`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({
        action: "request_update",
        message: "Please add the house number to your address.",
      }),
    });
    assert.equal(reqUpdateRes.status, 200);
    const afterReqUpdate = (await reqUpdateRes.json()) as {
      restaurant: { approvalStatus: string; adminFeedback: string; reviewThread: unknown[] };
    };
    assert.equal(afterReqUpdate.restaurant.approvalStatus, "needs_update");
    assert.equal(
      afterReqUpdate.restaurant.adminFeedback,
      "Please add the house number to your address."
    );
    assert.ok(afterReqUpdate.restaurant.reviewThread.length >= 2);

    // 5. Owner edits & resubmits -> status returns to pending
    const editRes = await fetch(`${baseUrl}/api/restaurants/submission/${sub._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: userCookie },
      body: JSON.stringify({
        address: "House 14, Road 7, Dhanmondi, Dhaka",
        resubmitNote: "Added house number 14.",
      }),
    });
    assert.equal(editRes.status, 200);
    const afterEdit = (await editRes.json()) as {
      restaurant: { approvalStatus: string };
    };
    assert.equal(afterEdit.restaurant.approvalStatus, "pending");

    // 6. Admin approves -> live on public /:slug
    const approveRes = await fetch(`${baseUrl}/api/admin/submissions/${sub._id}/review`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({ action: "approve", message: "Looks great, published!" }),
    });
    assert.equal(approveRes.status, 200);

    const liveRes = await fetch(`${baseUrl}/api/restaurants/${sub.slug}`);
    assert.equal(liveRes.status, 200);

    // 7. Owner deletes their submission
    const delRes = await fetch(`${baseUrl}/api/restaurants/submission/${sub._id}`, {
      method: "DELETE",
      headers: { Cookie: userCookie },
    });
    assert.equal(delRes.status, 200);
  });
});
