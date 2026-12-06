# Dhaka Bites — Community Restaurant Discovery & Review Platform

**Dhaka Bites** is a university software engineering project: a full-stack, community-powered restaurant discovery and review platform built for **Dhaka, Bangladesh**. It pairs an interactive OpenStreetMap neighborhood explorer with transparent 7-category dining ratings, Better Auth session security, and a moderated admin console.

---

## 1. Project Overview & Goals

- **Map-First Dhaka Discovery:** Browse neighborhoods from Old Dhaka to Uttara using OpenStreetMap and Leaflet without paid map APIs.
- **Transparent 7-Category Reviews:** Evaluate restaurants across *Food Quality, Taste, Portion Size, Service, Cleanliness, Atmosphere,* and *Value for Money* (plus optional BDT price paid).
- **Database-Enforced Review Integrity:** Strictly **one active review per user per restaurant** enforced at the MongoDB index level (`11000` duplicate key protection).
- **Honest Demo Verification Flows:** Includes a local development email code demo and a QR-linked mobile camera preview demo—explicitly labeled as non-identifying educational demos with **zero biometric or image storage**.

---

## 2. Feature List & Role Permissions Matrix

| Feature / Endpoint | Guest | Registered User | Admin |
| :--- | :---: | :---: | :---: |
| Browse `/`, `/explore`, `/map`, `/restaurants/[slug]` | ✅ | ✅ | ✅ |
| Filter by search, area, cuisine, price (`৳`–`৳৳৳`), rating | ✅ | ✅ | ✅ |
| Sign up (`/signup`), Sign in (`/login`), Password Reset Demo | ✅ | ✅ | ✅ |
| Create, edit, and delete own restaurant review | ❌ | ✅ | ✅ |
| Report a review or restaurant listing | ❌ | ✅ | ✅ |
| View & edit `/profile`, manage `/my-reviews` | ❌ | ✅ | ✅ |
| Access `/admin` moderation console | ❌ | ❌ | ✅ |
| Create/activate/deactivate/delete restaurants | ❌ | ❌ | ✅ |
| Moderate review visibility (`published` / `hidden` / `removed`) | ❌ | ❌ | ✅ |
| Resolve/dismiss reports, suspend/reactivate users, view `ModerationLog` | ❌ | ❌ | ✅ |

> **Note:** Administrators can hide or remove policy-violating reviews with a mandatory audit reason, but **cannot** silently edit or rewrite a user's review text.

---

## 3. Technology Stack & Architecture

- **Frontend (`dhaka_bites_client/`):** Next.js 16 (App Router, `cacheComponents: true`, `reactCompiler: true`), TypeScript, Tailwind CSS v4, shadcn `base-nova` (`@base-ui/react`), Leaflet + `react-leaflet`, `qrcode`, Better Auth React client.
- **Backend (`dhaka-bites_server/`):** Express 5 (TypeScript ESM), Better Auth (`mongodbAdapter`), Mongoose 9, Zod validation, `helmet`, `cors`, `express-rate-limit`.
- **Database:** Local MongoDB Community Server (or Docker MongoDB).

```mermaid
flowchart LR
  Browser["Next.js 16 Client (Port 3000)"] -->|REST + Cookies| API["Express 5 API (Port 5000)"]
  Mobile["Mobile Browser (/mobile-verify)"] -->|QR Token Complete| API
  API -->|Better Auth + Mongoose| DB[("MongoDB: dhaka_bites")]
  Browser -->|Tiles| OSM["OpenStreetMap Tiles"]
```

---

## 4. MongoDB Collections & Indexing Strategy

| Collection | Purpose | Key Indexes |
| :--- | :--- | :--- |
| `restaurants` | Dhaka restaurant listings & aggregate stats | `slug` (unique), `area`, `cuisine`, `priceRange`, `isActive`, text index on `{ name, area, cuisine }` |
| `reviews` | 8-score ratings, BDT price, review body | **Partial Unique Index** on `{ userId: 1, restaurantId: 1 }` where `status ∈ ["published", "pending", "hidden"]` |
| `reviewreports` | User-submitted abuse/inaccuracy reports | Sparse unique index on `{ reporterUserId: 1, reviewId: 1 }` |
| `moderationlogs` | Immutable audit trail of all admin actions | `adminUserId`, `createdAt` |
| `emailverificationcodes` | Hashed 6-digit dev demo codes (10-min expiry) | `email`, TTL index on `expiresAt` (`expireAfterSeconds: 3600`) |
| `verificationsessions` | Hashed QR demo tokens (5-min expiry) | `tokenHash` (unique), TTL index on `expiresAt` (`expireAfterSeconds: 3600`) |
| `user`, `session`, `account` | Managed by Better Auth MongoDB adapter | `email` (unique), session token |

---

## 5. Prerequisites

- **Node.js 20+** and **npm**
- **MongoDB** running locally on `mongodb://127.0.0.1:27017` (MongoDB Community Server or Docker: `docker run -d -p 27017:27017 --name dhaka-mongo mongo:7`)
- Optional: MongoDB Compass or NoSQLBooster to inspect collections

---

## 6. Local Installation & Environment Setup

There is **no root `package.json`**—install dependencies inside each project folder.

### 6.1 Backend Setup (`dhaka-bites_server`)
```bash
cd dhaka-bites_server
npm install
cp .env.example .env
```
Edit `dhaka-bites_server/.env`:
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:3000
MONGODB_URI=mongodb://127.0.0.1:27017/dhaka_bites
BETTER_AUTH_SECRET=replace_with_a_random_32_character_secret_key
BETTER_AUTH_URL=http://localhost:5000
SEED_ADMIN_EMAIL=admin@dhakabites.local
SEED_ADMIN_PASSWORD=ChangeMe123!
```
*(Never commit `.env` to Git.)*

### 6.2 Frontend Setup (`dhaka_bites_client`)
```bash
cd dhaka_bites_client
npm install
```
Create `dhaka_bites_client/.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:5000
# Optional for Same-Wi-Fi Mobile QR Demo:
# NEXT_PUBLIC_LAN_IP=192.168.1.50
```

---

## 7. Database Seed & Admin Account Setup

Run the idempotent seed script inside `dhaka-bites_server` to populate 10 sample Dhaka restaurants and create/update the initial Admin account from `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD`:

```bash
cd dhaka-bites_server
npx tsx seed/seed.ts
```

---

## 8. Run, Typecheck, Lint, Build, and Test Commands

### Run Locally (2 terminals)
```bash
# Terminal 1 — Express 5 API (http://localhost:5000)
cd dhaka-bites_server
npx tsx watch index.ts

# Terminal 2 — Next.js 16 Client (http://localhost:3000)
cd dhaka_bites_client
npm run dev
```

### Verification Commands
```bash
# Server typecheck & automated integration tests (Node built-in test runner)
cd dhaka-bites_server
npx tsc --noEmit
npx tsx --test tests/verify.test.ts

# Client lint, typecheck, and production build
cd dhaka_bites_client
npm run lint
npx tsc --noEmit
npm run build
```

---

## 9. Same-Wi-Fi Mobile QR Face-Verification Demo Guide

1. Find your computer's local Wi-Fi IPv4 address (e.g., `ipconfig` on Windows -> `192.168.x.x`).
2. Set `NEXT_PUBLIC_LAN_IP=192.168.x.x` in `dhaka_bites_client/.env.local` and `LAN_CLIENT_URL=http://192.168.x.x:3000` in `dhaka-bites_server/.env`.
3. Restart both servers and sign up at `http://localhost:3000/signup`.
4. After the local email code step, scan the generated QR code with your phone on the same Wi-Fi network (or click **Open in Local Browser Tab** on a single laptop).
5. **HTTPS / Secure-Context Note:** Mobile browsers restrict `navigator.mediaDevices.getUserMedia()` on plain `http://192.168.x.x` origins. For live mobile camera preview over LAN, either use a local HTTPS tunnel/reverse proxy or enable the browser's insecure-origin flag for testing. Even if the camera is blocked, `/mobile-verify` lets you complete the simulated demo confirmation cleanly.

---

## 10. Demo Limitations, Security Controls & Presentation Walkthrough

### Security Controls Implemented
- **Cookies & CORS:** `httpOnly`, `SameSite=Lax` cookies; strict CORS origin allowlist with `credentials: true`.
- **Rate Limiting:** `express-rate-limit` on auth, verification, review, and report routes.
- **XSS & Enumeration Protection:** HTML tag stripping on all user-submitted text; generic login and password-reset error messages; `devDemoCode` is strictly suppressed when `NODE_ENV=production`.
- **Zero Biometric Storage:** `/mobile-verify` never captures, uploads, or stores camera frames or facial templates; QR tokens are stored only as SHA-256 hashes with 5-minute expiry and replay protection.

### Honest Demo Limitations
- Seeded restaurants are explicitly marked **Sample Data**.
- Email verification and password reset use a local dev demo box (`LOCAL DEV DEMO — NO REAL EMAIL SENT`) instead of a paid SMTP provider.
- The simulated mobile face-check does **not** verify real-world identity or prevent Sybil accounts (a regulated KYC provider would be required in production).

### University Presentation Walkthrough (5 Minutes)
1. **Home & Explore (`/`, `/explore`):** Search "Kachchi" or filter by Dhanmondi / `৳৳` Moderate.
2. **Interactive Map (`/map`):** Switch between Split View, Map View, and List View; click a pin popup.
3. **Signup + Demo Verification (`/signup` -> `/mobile-verify`):** Show local dev email code box + QR mobile demo check.
4. **Restaurant Details & Review (`/restaurants/[slug]`):** Submit a 7-category review, show duplicate review `409` protection, edit/report a review.
5. **Admin Console (`/admin`):** Sign in with `SEED_ADMIN_EMAIL`, hide a review with a reason, and inspect the immutable `ModerationLog`.

