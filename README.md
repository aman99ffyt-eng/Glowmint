# Glowmint — Full-Stack E-Commerce Application

A production-ready full-stack E-Commerce platform built with **Next.js (App Router)**, **Tailwind CSS v4**, **Supabase (PostgreSQL + Auth + RLS)**, and **ImageKit.io** (photos & videos), optimized for zero-cost hosting on **Vercel**.

---

## Features Implemented

### Storefront (`/`, `/products/[slug]`, `/checkout`, `/orders`)
- **Live-Only Catalog:** Displays only `is_live = true` products with search, category filter pills, and sorting.
- **ImageKit Media Gallery:** Multi-photo and video gallery with thumbnails and fullscreen lightbox viewer using free ImageKit CDN transforms (`?tr=w-...,q-...,f-auto`) to conserve Vercel quota.
- **Social Proof Reviews:** Rating breakdown histogram, filter pills (`With Photos/Videos`, star filters), reviewer city/location (`Rahul Sharma • Mumbai`), emerald **Verified Buyer** badge, clickable photo/video thumbnails, and logged-in customer review submission with ImageKit uploads.
- **Auth Modal:** Supports **Phone Number OTP** (`+91` default) and **Google OAuth / Gmail Email OTP**.
- **Dynamic Checkout (`/checkout`):** Fetches only `is_enabled = true` payment gateways (`Razorpay`, `Cashfree`, `FreePay / PhonePe`, `Manual UPI`) without ever exposing secrets. Recalculates order totals authoritatively on the server.
- **My Orders & Complaint Tracking (`/orders`):** Raise complaints on any order and track live status stepper (`Pending` → `Working` → `Resolved`) with staff replies.

### Admin & Staff Dashboard (`/admin`)
- **3-Level RBAC:**
  - `super_admin` — Full access (automatically granted to the **very first registered user** via a race-safe PostgreSQL trigger).
  - `staff` — Sees **only** sidebar modules enabled in their `permissions` JSON (`can_manage_products`, `can_moderate_reviews`, `can_manage_complaints`).
  - `customer` — Blocked from `/admin` with HTTP 403.
- **Product Manager (`/admin/products`):** Create/edit products, upload multiple photos & videos to ImageKit, set price/compare price/stock, and toggle **Live / Draft** with one click.
- **Seeded Review Creator (`/admin/reviews`):** Add realistic social-proof reviews (product, customer name, city, star rating, text, ImageKit photos/videos, Verified Buyer toggle) that render identically to customer reviews, plus review moderation.
- **Complaint Desk (`/admin/complaints`):** Filter tabs (`All`, `Pending`, `Working`, `Resolved`), assign staff, update status, and send resolution replies.
- **Staff Manager (`/admin/staff`, Super Admin Only):** Add/invite staff by email or phone (supports pre-signup invites auto-applied via DB trigger!) and toggle permission checkboxes.
- **Dynamic Payment Gateways (`/admin/payments`, Super Admin Only):** Configure Razorpay, Cashfree, FreePay/PhonePe, and Manual UPI with API keys, masked secret keys, and instant Enable/Disable switches.

---

## Setup Guide

### 1. Environment Variables
Update `.env.local` (and add the same keys in Vercel Project Settings):

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=YOUR_SUPABASE_SERVICE_ROLE_KEY

NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT=https://ik.imagekit.io/26ixyvbbnr
NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY=public_QBBVN+1lwKQ2WkVVdCYmlAJ51O4=
IMAGEKIT_PRIVATE_KEY=YOUR_IMAGEKIT_PRIVATE_KEY

NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

### 2. Run Database Schema & RLS
Open **Supabase Dashboard → SQL Editor** and run:
1. [`supabase/migrations/001_initial_schema.sql`](./supabase/migrations/001_initial_schema.sql) (creates all tables, advisory-locked first-user `super_admin` trigger, pending staff invite trigger, anti-privilege-escalation trigger, RLS helper functions, RLS policies, safe `get_enabled_payment_gateways()` RPC, and the 4 default payment gateway rows).
2. *(Optional)* [`supabase/seed.sql`](./supabase/seed.sql) for 6 sample live products and realistic social-proof reviews.

### 3. Enable Auth Providers in Supabase
In **Supabase Dashboard → Authentication → Providers**:
- **Phone:** Enable SMS provider (e.g., Twilio, MessageBird, or Vonage) for Phone Number OTP.
- **Google:** Enable Google OAuth and add redirect URL `https://your-domain.vercel.app/auth/callback` (and `http://localhost:3000/auth/callback` locally).
- **Email:** Enabled by default. For 6-digit Gmail OTP codes, update **Email Templates → Magic Link** to include `{{ .Token }}`.

### 4. Local Development
```bash
npm install
npm run dev
```

### 5. Deploy to Vercel (Zero-Cost Hobby Plan)
1. Push this repository to GitHub/GitLab.
2. Import it into Vercel and set the environment variables listed above.
3. Deploy — your first signed-in user automatically becomes **Super Admin**.
