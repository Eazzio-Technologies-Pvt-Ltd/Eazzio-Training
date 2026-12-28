# Eazzio Training — Master Task List (Merged Implementation Plan)

**Standalone app:** `/home/rahul-kumar/Desktop/Eazzio-Training/` (`web/`, `backend/`, `mobile/`, `docs/`)  
**Overview page:** `/home/rahul-kumar/Desktop/Eazzio-official/` (`feature/training` branch)  
**Local DB:** Docker PostgreSQL (`localhost:5433`, db `eazzio_training`)  
**Git:** Initialized with `.gitignore` (initial local commit created; no push yet)

---

## Completed Phases
- [x] **Phase 0:** Cleanup, scaffold, `AGENTS.md`, `docs/API_CONTRACT.md`, `docs/DECISIONS.md`, `docs/TASKS.md`, `backend/.env.example`.
- [x] **Phase 1:** Backend + Web setup, Express 5 API, landing page & interest form.
- [x] **Phase 2:** Overview page in `Eazzio-official/training` linking to standalone app.
- [x] **Phase 3:** Full Prisma schema & **11 migrations** applied on local Docker Postgres (`Session`, `Registration`, `Payment`, `Lead`, `Voucher`, `AdminUser`, `EmailOtp`, `Service` [24 seeded], `Company` [parked], `Participant`, `RefreshToken`, `Certificate`).
- [x] **Phase 4:** Web public & client portal (`/`, `/login`, `/signup`, `/client/*`, `/verify/:code`, `/terms`, `/corporate`, `/booking/success`), 24 editable services, IST + local time, responsive breakpoints (`xs` to `vr`), auto-filled booking form, WhatsApp button (public pages only).
- [x] **Phase 6:** Admin & Staff dashboards with strict **RBAC & `<RoleRoute />` isolation**:
  - 8-stage workflow (`REQUESTED → QUOTED → ACCEPTED → ADVANCE_PAID → TRAINER_ASSIGNED → DELIVERED → BALANCE_PAID → COMPLETED` / `CANCELLED`)
  - Auto-move `REQUESTED → QUOTED` on quote save; decimal ₹/paise quote calculator; overpayment guards
  - Staff assigned jobs + JPG/PNG completion photo upload (max 5 MB) + Admin lightbox viewer
  - **Participants** panel on `My Appointments`: row-locked `$transaction` limit from `quotedHeadcount`, cannot lower below count, duplicate email blocked (`409`), `403` isolation, RFC-4180 CSV parser + BOM strip + 500-row cap + summarized errors
  - **Admin → Registrations**: filter by appointment, mark `PRESENT`/`ABSENT`, export CSV, **Issue Certificates**
  - **Certificates**: idempotent issuance (`PRESENT` only on `COMPLETED`), printable card, public `/verify/:code` page
  - **Auth:** 15m JWT access token + 7d rotating SHA-256 `RefreshToken`, single-flight refresh mutex (`authFetch`), expired-session toast & redirect
  - **Production Hardening:** `backup-db.sh`, `seed.js` prod guard, `enable-rls.sql`, structured JSON logger + `x-request-id`, deep DB health check, CSP/HSTS/X-Frame headers, graceful shutdown, React `ErrorBoundary`, `prefers-reduced-motion`, code splitting (`React.lazy`), `Skeleton` / `ErrorState`, `dependabot.yml`, `node:test` integration suite (4/4 passing)

---

## Remaining Tasks (In Order)

### Phase 5 — Online Payments, Webhooks & Email
- [x] Configure Brevo SMTP (`FROM_EMAIL=eazziogroup@11457538.brevosend.com`) and verify live send.
- [x] Unblock `eazziogroup@gmail.com` in Brevo **Transactional → Blocked/Unsubscribed** (re-test sent).
- [x] Add `RAZORPAY_KEY_ID` (`rzp_test_...`), `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` to `backend/.env`.
- [x] Razorpay order creation, HMAC verification (`/payments/verify`), & idempotent webhook handler (`/webhooks/razorpay`) built in `paymentController.js`.
- [ ] Configure Razorpay Webhook URL & `RAZORPAY_WEBHOOK_SECRET` on deployed HTTPS backend (not needed locally).
- [x] Local payment checks passed: abandoned checkout (`PENDING`, seat unchanged), invalid payment signature (`400`), missing webhook signature (`400`).
- [ ] Live webhook checks (paid capture + duplicate webhook retry): run after HTTPS deploy with `RAZORPAY_WEBHOOK_SECRET`.
- [x] Client **Vouchers** tab & `GET /api/v1/training/me/vouchers` wired (auto-issuance activates with paid webinar checkouts).

### Phase 7 — Flutter Mobile App (`mobile/`)
- [x] `Dio` API client with auto-refresh (`api_client.dart`) & role-based GoRouter shell (`main.dart`).
- [x] Client screens: **Login**, **Signup**, **Forgot Password**, **Services**, **Book Appointment**, **Appointments** (with Accept Quote), **Participants**, **Certificates**.
- [x] Role screens: **Staff Dashboard** (`/staff`) & **Admin Dashboard** (`/admin`).
- [ ] Run `cd mobile && flutter pub get && flutter run` on Android emulator / device (`API_BASE_URL` for LAN testing).
- [ ] Verify Google Play / Apple App Store billing rules before publishing.

### Phase 8 — Launch & Go-Live Checklist
- [ ] Rotate credentials previously pasted into chat (Neon DB, Redis, Cloudinary, Mappls, Brevo SMTP).
- [ ] Replace demo `admin@eazzio.local` and `staff@eazzio.local` passwords in production.
- [ ] Replace placeholder `VITE_WHATSAPP_NUMBER` in `web/.env` and finalize legal text in `web/src/pages/Terms.jsx` (PRD §14).
- [ ] Move completion/profile photos from base64 in Postgres to S3/R2/Cloudinary.
- [ ] Connect Sentry DSN to global error handler in `backend/src/server.js`.
- [ ] Deploy with `NODE_ENV=production`, HTTPS, CDN, `backend/scripts/enable-rls.sql`, and daily `backend/scripts/backup-db.sh` cron.

---

## PRD Functional Requirements Coverage (F1–F12)
| ID | Requirement | Status |
|---|---|---|
| F1 | List published upcoming sessions / services, filter by track | Done (Web + Mobile) |
| F2 | Registration / appointment form (E.164 mobile, email, org, consent) | Done (Web + Mobile) |
| F3 | Online payment (UPI, cards), server verification | Pending Razorpay test keys (Phase 5) |
| F4 | Seat / headcount limit enforced inside DB transaction | Done (Participants) / Pending Razorpay seats |
| F5 | Confirmation email with booking ref; meeting link gated to paid | SMTP ready (Phase 5) |
| F6 | ₹500 TCTC voucher code (single use, 30-day expiry) | Pending paid webinar flow (Phase 5) |
| F7 | Corporate/college enquiry form | Done (Web + Mobile) |
| F8 | Admin create, edit, publish, cancel services & sessions | Done |
| F9 | Admin view registrations & leads, mark attendance, export CSV | Done |
| F10 | Tag leads by source and interest | Done |
| F11 | WhatsApp contact button on public pages | Done (placeholder number) |
| F12 | GST invoices & attendance certificates | Certificates Done (`/verify/:code`); GST text pending |

## Prerequisites Needed From User
1. Add Razorpay **test** keys (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`) to `backend/.env` before Phase 5.
2. Confirm open PRD §14 items (gateway entity, GST inclusivity & overseas pricing, refund policy, lead SLA, certificate signatory) before production launch.
