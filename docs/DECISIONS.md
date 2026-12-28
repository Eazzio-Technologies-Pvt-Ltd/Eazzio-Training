# Eazzio Training — Decisions & Conflicts Log

## Architectural Decisions
- **Standalone repository:** Built at `/home/rahul-kumar/Desktop/Eazzio-Training/` (`web/`, `backend/`, `mobile/`, `docs/`).
- **Database:** PostgreSQL (Neon) with Prisma ORM; separate development database.
- **Currency & Time:** Store money in smallest unit (paise) + `currency` code (`INR`). Store timestamps in UTC; display IST + visitor's local time.
- **Mobile Auth:** Email OTP for "My bookings" (no admin in mobile app).

## Conflicts, Gaps & Placeholders (Do Not Invent)
- PRD file on disk is lowercase `prd.md` (`/home/rahul-kumar/Desktop/Eazzio-Training/prd.md`), not `PRD.md`.
- Payment gateway account entity (Thesis Eduventures vs Eazzio): **PLACEHOLDER / OPEN** (§14.1).
- GST inclusivity of listed prices **and overseas attendee pricing**: **PLACEHOLDER / OPEN** (§14.2).
- Refund and cancellation policy text: **PLACEHOLDER / OPEN** (§14.3).
- Corporate sprint Saturday schedule vs TCTC working hours: **PLACEHOLDER / OPEN** (§14.4).
- Lead follow-up owner and SLA: **PLACEHOLDER / OPEN** (§14.5).
- Certificate signatory details: **PLACEHOLDER / OPEN** (§14.6).
- Trainer bio/details: **PLACEHOLDER / OPEN**.
- Legal check for India's DPDP Act & overseas laws (GDPR, minors): **OPEN** (§10).
- International card acceptance on Razorpay (needs account activation): **OPEN** (§11).
- Hosting provider for `eazzio.com` (and SPA rewrite rule location): **UNKNOWN** from repo. Standalone app hosting is separate from `eazzio.com` (§11).
