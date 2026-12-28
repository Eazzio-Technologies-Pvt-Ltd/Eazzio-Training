# Eazzio Training — API Contract (v1 draft)

Base URL: `/api/v1` (single API serving both `web/` and `mobile/`).

## Public Endpoints
| Method | Path | Purpose | Rate Limited |
|---|---|---|---|
| `GET` | `/health` | Service health check | No |
| `POST` | `/training/interest` | Phase 0 interest form (`name`, `email`, `mobile` E.164, `interest`, `consent`) | Yes |
| `GET` | `/training/sessions` | List published upcoming sessions (`?track=webinar\|seminar\|corporate`) | No |
| `GET` | `/training/sessions/:slug` | Session detail (no `meetingLink` exposed publicly) | No |
| `POST` | `/training/enquiries` | Corporate / college enquiry (`organisation`, `contactName`, `email`, `mobile`, `teamSize`, `location`, `topic`, `preferredDate`, `consent`) | Yes |
| `POST` | `/training/registrations` | Create pending registration & Razorpay order (amount calculated server-side) | Yes |
| `POST` | `/training/payments/verify` | Verify Razorpay signature server-side, confirm seat atomically, send confirmation email | Yes |
| `POST` | `/training/webhooks/razorpay` | Idempotent Razorpay webhook handler | Signature verified |

## Mobile "My Bookings" (Email OTP)
| Method | Path | Purpose |
|---|---|---|
| `POST` | `/training/auth/otp/request` | Send one-time code to email |
| `POST` | `/training/auth/otp/verify` | Verify OTP and issue short-lived JWT |
| `GET` | `/training/me/bookings` | Authenticated user's confirmed bookings (includes `meetingLink` only for paid seats) |

## Admin Endpoints (JWT + `ADMIN` role)
| Method | Path | Purpose |
|---|---|---|
| `POST` | `/training/admin/login` | Admin login |
| `GET` | `/training/admin/sessions` | List all sessions (draft/published/cancelled) |
| `POST` | `/training/admin/sessions` | Create session |
| `PATCH` | `/training/admin/sessions/:id` | Edit / publish / cancel session |
| `GET` | `/training/admin/registrations` | List registrations |
| `PATCH` | `/training/admin/registrations/:id/attendance` | Mark attendance |
| `GET` | `/training/admin/leads` | List leads/enquiries |
| `GET` | `/training/admin/export/:type` | CSV export (`registrations` or `leads`) |
