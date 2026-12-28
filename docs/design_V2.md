# Eazzio Training — Design System V2 (Minimal)

One shared visual language across **Web (`web/`)** and **Flutter Mobile (`mobile/`)**, aligned with the Eazzio product family.

---

## 1. Core Principles
- **Minimal & calm:** Generous whitespace, flat surfaces with subtle `1px` borders, no heavy drop shadows.
- **Role clarity:** Navy `#081538` anchors navigation and authority; Emerald `#00d790` highlights primary actions and verified states.
- **Mobile-first:** Every screen works cleanly from `360px` small phones up to `1920px` VR/ultrawide displays.

---

## 2. Color Tokens (Verified from `Eazzio-Books` & `Eazzio-official`)
| Token | Hex | Usage |
|---|---|---|
| **Navy Primary** | `#0B1437` | Sidebars, app bars, dark auth headers, text on emerald |
| **Teal-Green Accent** | `#0CD693` | Primary CTAs, links, active nav highlights, focus borders |
| **Teal-Green Dark** | `#0AAF7A` | Hover / pressed state for primary CTAs |
| **Emerald Soft** | `rgba(12, 214, 147, 0.12)` | Active sidebar pills, verified badges |
| **Canvas Background** | `#F8FAFC` | Page background (light mode) |
| **Surface** | `#FFFFFF` | Cards, modals, tables, inputs |
| **Border Subtle** | `#E2E8F0` | Card outlines, table dividers, top-bar bottom rule |
| **Border Input** | `#CBD5E0` | Default form input border (`Eazzio-Books` token) |
| **Text Label** | `#1A202C` | Headings, form labels, main content |
| **Text Body** | `#718096` | Subtitles, metadata |
| **Text Placeholder** | `#A0AEC0` | Input hint/placeholder text |
| **Status — Info** | `#EFF6FF` / `#2563EB` | Client accent, active info badges |
| **Status — Success** | `#DCFCE7` / `#16A34A` | Paid, completed, verified badges |
| **Status — Warning** | `#FEF3C7` / `#D97706` | Pending quotes, skipped CSV rows, vouchers |
| **Status — Danger** | `#FEE2E2` / `#EF4444` | Errors, delete actions, expired/failed badges |
| **Status — Purple** | `#F3E8FF` / `#7E22CE` | Secondary category pills |
| **Role — Client** | `#2563EB` | Client selector card accent |
| **Role — Staff** | `#0D9488` | Staff selector card accent |
| **Role — Admin** | `#0B1437` | Admin selector card accent |

> Scanned read-only Desktop Flutter apps: `Eazzio-Books`, `Eazzio-Reminder`, `Eazzio-School`, `Eazzio_Mail`, `Eazzio-Payroll-New`, `Eazzio_tellecaller_`, `Git_Pull`, `KC Invest`.

---

## 3. Typography
- **Font:** `Inter`, system sans-serif fallback.
- **Page Title:** `20–24px`, `800` weight, tight tracking.
- **Section Heading:** `16px`, `700` weight.
- **Body / Table Text:** `13–14px`, `400–500` weight.
- **Labels / Badges / Hints:** `11–12px`, `600–700` weight.

---

## 4. Components
### Cards
- Background: `#ffffff`
- Border: `1px solid #e2e8f0` (role selector cards: `1.5px` colored border)
- Radius: `16px`
- Elevation: flat (`0` on mobile, subtle `shadow-sm` on web)
- Padding: `16px` (mobile) / `20–24px` (desktop)

### Buttons
- **Primary CTA:** `#00d790` fill, `#081538` bold text, radius `10–12px`, vertical padding `12–14px`.
- **Secondary:** `#ffffff` fill, `1px solid #cbd5e1` border, `#0f172a` text.
- **Ghost / Link:** No background, `#2563eb` or `#00d790` text.

### Form Inputs
- White `#ffffff` fill, `1px solid #cbd5e1` border, radius `12px`, comfortable padding (`12–14px`).
- Focus ring: `1.8px solid #00d790`.
- Inline validation messages directly beneath the field in `#dc2626`.

### Status Badges
- Pill (`999px`), `10–11px` bold uppercase, soft tint background (`emerald-50`, `amber-50`, `red-50`, `slate-100`).

---

## 5. Responsive Breakpoints (`web/src/index.css`)
| Token | Min Width | Target |
|---|---|---|
| `xs` | `360px` | Small phones |
| `sm-phone` | `414px` | Standard smartphones |
| `sm` | `640px` | Large phones |
| `md` | `768px` | Tablets (table view begins) |
| `lg` | `1024px` | Laptops (persistent sidebar) |
| `xl` | `1280px` | Desktop PC |
| `2xl` | `1536px` | Wide desktop |
| `vr` | `1920px` | VR / ultrawide |

---

## 6. Navigation Pattern
- **Web:** Persistent `#081538` left sidebar (`lg+`) collapsing to slide-over drawer (`< lg`); white top bar with page title and initials avatar.
- **Mobile (Flutter):** Navy `AppBar` (`#081538`), bottom `NavigationBar` for Client (`Services | Book | Appointments | Certs | Profile`), dedicated clean screens for Staff and Admin.
- **Role Selector:** 3 compact square cards **side by side** (`Client | Staff | Admin`) on `#081538` canvas with colored borders.

---

## 7. Motion & Accessibility
- Respect `prefers-reduced-motion: reduce`.
- Always pair color status with clear text labels.
- Keep touch targets at least `44×44px` on mobile.
- Use skeleton loaders during async fetches and clear retry buttons on error states.
