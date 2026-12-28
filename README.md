# Eazzio Training

Standalone full-stack training, workshop booking, and certificate verification platform for **Eazzio Technologies Pvt Ltd**.

---

## Project Structure

```text
Eazzio-Training/
├── backend/        # Express 5 + Prisma + PostgreSQL REST API
├── web/            # React + Vite + Tailwind CSS v4 frontend
├── mobile/         # Flutter app (Client, Staff & Admin roles)
├── docs/           # API contract, design tokens, decisions & task checklists
└── docker-compose.yml  # Local PostgreSQL container (port 5433)
```

---

## Tech Stack

- **Backend:** Node.js, Express 5, Prisma ORM, PostgreSQL (local Docker for dev; **NeonDB** serverless PostgreSQL for production), JWT (15m access + 7d rotating SHA-256 refresh tokens), Brevo SMTP, Razorpay (test orders configured; webhook secret pending HTTPS deploy)
- **Web:** React, Vite, Tailwind CSS v4, React Router, `React.lazy` code splitting
- **Mobile:** Flutter, GoRouter, Dio (single-flight refresh), `flutter_secure_storage`
- **Brand Palette (V2):** Navy `#0B1437`, Teal-Green `#0CD693`, Light Canvas `#F8FAFC`

---

## Roles & Key Features

- **Public:** Landing page, services catalog, corporate/college booking form, public certificate verification (`/verify/:code`), legal placeholders (`/terms`, `/privacy`, `/refund-policy`)
- **Client (`USER`):** Overview KPIs, Browse Services, Book Appointment, My Appointments (accept quote, manage participants with CSV bulk upload & auto-collapse when full), Vouchers *(Under Development)*, Certificates (print & verify link), Profile (edit & delete account)
- **Staff (`STAFF`):** Assigned jobs, sessions, delivery notes & completion photo upload (JPG/PNG, max 5 MB), completed history
- **Admin (`ADMIN`):** 8-stage booking workflow (`REQUESTED → QUOTED → ACCEPTED → ADVANCE_PAID → TRAINER_ASSIGNED → DELIVERED → BALANCE_PAID → COMPLETED` / `CANCELLED`), decimal ₹/paise quote calculator with overpayment guards, services CRUD, sessions, staff & client management, attendance marking, idempotent certificate issuance, CSV exports

---

## Local Development Setup

### 1. Start PostgreSQL (Docker)

```bash
docker compose up -d
```

Runs local PostgreSQL on `localhost:5433` (database: `eazzio_training`).

### 2. Backend API (`:5000`)

```bash
cd backend
cp .env.example .env   # fill in local values; never commit .env
npm install
npx prisma migrate deploy
npm run dev
```

Health check: `GET http://localhost:5000/api/v1/health`

Run integration tests:

```bash
node --test backend/tests/integration.test.js
```

### 3. Web Frontend (`:5173`)

```bash
cd web
npm install
npm run dev
```

Production build: `npm run build`

### 4. Flutter Mobile App

```bash
cd mobile
flutter pub get
flutter analyze lib/
flutter build apk --release
```

Pass `--dart-define=API_BASE_URL=http://<HOST>:5000/api/v1/training` for local/LAN testing.

---

## Database & Security Rules

- **Production DB:** NeonDB (serverless PostgreSQL). Always use `sslmode=require`.
- **Never commit** `.env`, connection strings, API keys, private keys, SQL dumps, or backups (enforced by `.gitignore`).
- **Keep in Git:** `backend/prisma/schema.prisma`, `backend/prisma/migrations/**/*.sql`, `backend/prisma/seed.js`, `backend/scripts/enable-rls.sql`, and `.env.example` files.
- **No secrets in frontend:** Client-side env vars must never contain database credentials or server secrets.

---

## Documentation

- [docs/TASKS.md](docs/TASKS.md) — Master task checklist (merged implementation plan)
- [docs/MOBILE_TASKS.md](docs/MOBILE_TASKS.md) — Mobile verification checklist
- [docs/API_CONTRACT.md](docs/API_CONTRACT.md) — API endpoints & contracts
- [docs/design_V2.md](docs/design_V2.md) — Shared Eazzio Design System V2 tokens
- [docs/DECISIONS.md](docs/DECISIONS.md) — Architecture & product decisions
