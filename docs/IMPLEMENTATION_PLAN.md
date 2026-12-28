# Eazzio Training — Implementation Plan

**Source of truth:** `prd.md` + `AGENTS.md` + `docs/TASKS.md`  
**Standalone workspace:** `/home/rahul-kumar/Desktop/Eazzio-Training/` (`web/`, `backend/`, `mobile/`, `docs/`)  
**Overview page:** `/home/rahul-kumar/Desktop/Eazzio-official/` (`feature/training` branch)

---

## Status Overview

| Phase | Goal | Status | Gate / Proof |
|---|---|---|---|
| **Phase 0** | Env cleanup, scaffold, `AGENTS.md`, API contract, decisions & tasks | Done | Files created; copied `.env` removed |
| **Phase 1** | Backend + Web setup, `/training` landing page & interest form | Code Done | `node --check` passed; live DB test pending `DATABASE_URL` |
| **Phase 2** | Clean overview page at `eazzio.com/training` | Done | `git status` clean of backend changes; broken `.env.example` reverted |
| **Phase 3** | Full Prisma schema (`Session`, `Registration`, `Payment`, `Lead`, `Voucher`, `AdminUser`, `EmailOtp`) | Next | Show schema & migration before applying |
| **Phase 4** | Web public pages & corporate enquiry (`F1`, `F7`, `F10`, `F11`) | Pending | Mobile-first build + screenshots + IST/local time |
| **Phase 5** | Registration, Razorpay test payment, webhook, email, voucher (`F2`–`F6`) | Pending | Tests: success, failure, abandoned, duplicate webhook, full session |
| **Phase 6** | Admin panel with JWT login & roles (`F8`, `F9`, `F12` manual notes) | Pending | Protected routes, CRUD, attendance, CSV export |
| **Phase 7** | Flutter app (Riverpod, GoRouter, Dio) + Play/Apple billing policy check | Pending | Policy report + app browsing/booking/OTP proof |
| **Phase 8** | Testing, lint, type check, production build & release readiness | Pending | Full PRD acceptance criteria matrix |

---

## Phase-by-Phase Plan

### Phase 3: Full Data Model & Migration
- **Models in `backend/prisma/schema.prisma` (PostgreSQL / Neon):**
  - `Session`: `id`, `slug` (unique), `title`, `track` (`WEBINAR`/`SEMINAR`/`CORPORATE`), `description`, `outcomes`, `agenda`, `mode` (`ONLINE`/`ONSITE`/`HYBRID`), `venue`, `trainerName` (placeholder allowed), `startAt` (UTC), `endAt` (UTC), `pricePaise` (int, smallest unit), `currency` (`INR`), `capacity`, `seatsTaken`, `status` (`DRAFT`/`PUBLISHED`/`CANCELLED`), `meetingLink` (hidden from public API), `createdAt`, `updatedAt`.
  - `Registration`: `id`, `bookingRef` (unique), `sessionId`, `name`, `mobile` (E.164), `email`, `city`, `organisation`, `paymentStatus` (`PENDING`/`PAID`/`FAILED`/`REFUNDED`), `attendance` (`UNMARKED`/`PRESENT`/`ABSENT`), `consent`, `consentAt`, `createdAt`.
  - `Payment`: `id`, `registrationId`, `razorpayOrderId` (unique), `razorpayPaymentId` (unique nullable), `amountPaise`, `currency`, `status`, `webhookEventId` (idempotency), `rawStatus`, `createdAt`, `updatedAt`.
  - `Lead`: `id`, `type` (`INTEREST`/`CORPORATE`/`COLLEGE`), `name`, `organisation`, `email`, `mobile` (E.164), `teamSize`, `location`, `topic`, `preferredDate`, `interest`, `source`, `message`, `consent`, `consentAt`, `status`, `createdAt`.
  - `Voucher`: `id`, `code` (unique), `registrationId`, `valuePaise` (50000 = ₹500), `currency`, `expiresAt` (+30 days), `redeemed`, `redeemedAt`.
  - `AdminUser`: `id`, `email` (unique), `passwordHash`, `name`, `role` (`ADMIN`/`STAFF`), `createdAt`.
  - `EmailOtp`: `id`, `email`, `codeHash`, `expiresAt`, `usedAt`, `createdAt` (for mobile "My bookings").
- **Gate:** Show full `schema.prisma` and generated SQL migration **before** running `prisma migrate dev` against Neon dev DB.

### Phase 4: Web Public Pages & Corporate Enquiry
- Routes in `web/src/App.jsx`:
  - `/training` — Hero, upcoming published sessions (filterable by track), 3 tracks, how it works, FAQ, interest form (`F1`).
  - `/training/:slug` — Outcomes, agenda, IST + visitor local time, mode, venue, price, seats left, trainer placeholder, Book CTA.
  - `/training/corporate` — Sprint formats, price range, Eazzio demo note, SME/college enquiry form (`F7`, `F10`).
  - `/training/success` — Booking reference & next steps.
  - `/training/terms` — Terms, refund/cancellation & privacy placeholders (marked clearly until approved).
- Shared: floating WhatsApp click-to-chat button (`F11`), `react-helmet-async` titles/descriptions, GA4 event hooks (`session_view`, `form_start`, `payment_success`, `enquiry_sent`), Turnstile integration slot.

### Phase 5: Registration, Razorpay Test Payment, Webhook, Email & Voucher
- Backend endpoints:
  - `POST /api/v1/training/registrations` — validates `F2`, checks `PUBLISHED` status, `startAt > now`, and seat availability inside a **DB transaction**, calculates `amountPaise` **on the server**, creates Razorpay test order.
  - `POST /api/v1/training/payments/verify` — HMAC-SHA256 signature verification, atomically confirms seat (`seatsTaken < capacity`), prevents overselling (`F4`), generates `Voucher` (`F6`) for webinars, sends confirmation email with `bookingRef` + `meetingLink` **only to paid registrants** (`F5`).
  - `POST /api/v1/training/webhooks/razorpay` — signature-verified and **idempotent** on `webhookEventId` / `razorpayPaymentId`.
- Tests required at Gate: success, failed payment, abandoned checkout, repeated webhook, and full session race condition.

### Phase 6: Admin Panel (`/training/admin`)
- JWT login (`POST /api/v1/training/admin/login`) with role guard (`ADMIN` / `STAFF`).
- UI & API: create/edit/publish/cancel sessions (`F8`), view registrations & leads (`F9`), tag leads (`F10`), mark attendance, export CSV, notes for manual GST invoice & certificate issuance (`F12`).

### Phase 7: Flutter Mobile App (`mobile/`)
- First: check current **Google Play** and **Apple App Store** rules for selling live online vs in-person sessions and report with sources.
- Stack: Flutter, Riverpod, GoRouter, Dio talking to `/api/v1`.
- Screens: session list & track filter, session detail, registration, Razorpay checkout, My bookings (email OTP sign-in), corporate enquiry, WhatsApp contact. **No admin in mobile app.**

### Phase 8: Testing & Release Readiness
- Run lint, build, backend tests, and verify every PRD acceptance criterion (`Pass` / `Fail` / `Not tested` with proof).
- Final report: changed files, env variable names, deployment steps (including SPA rewrite + OG/WhatsApp preview approach), and remaining open placeholders.

---

## Prerequisites Needed From User
1. Add Neon **development** `DATABASE_URL` to `/home/rahul-kumar/Desktop/Eazzio-Training/backend/.env`.
2. Add Razorpay **test** keys (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`) before Phase 5.
3. Add SMTP credentials before Phase 5 email testing.
4. Confirm open PRD §14 items (gateway entity, GST inclusivity & overseas pricing, refund policy, Saturday sprint vs TCTC hours, lead SLA, certificate signatory) before production launch.
