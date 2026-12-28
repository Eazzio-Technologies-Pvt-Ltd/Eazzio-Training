# PRD: Eazzio Training (eazzio.com/training)

Rahul Kumar · Version 1.0 draft · 25 December 2026 · Approver: Sagar Sir

## 1. Summary

Add a `/training` section to eazzio.com where students and businesses can find, book and pay for Eazzio Training sessions. Thesis Eduventures Pvt. Ltd. is the billing and certification entity. It runs outside Tinplate CTC (TCTC) batch hours. The target market is global for online sessions; on-site seminars and sprints start in Jamshedpur and Ranchi. People and organisations can also reach out to Eazzio for custom training on AI tools and any tech-related skills. The page is not live yet.

In one line: short, practical AI and tech workshops for students and businesses, which also feed TCTC admissions and Eazzio software sales. All sessions and webinars can be scheduled as per the client, college, or team booking the Eazzio team (on-demand appointments outside TCTC batch hours).

## 2. Goals and success metrics

The section should earn workshop revenue, feed Tinplate CTC (TCTC) admissions (via a ₹500 voucher for webinar attendees) and create leads for Eazzio Books, Eazzio Payroll and TR@NSForce. Targets below are for the first 30 days of the pilot and are proposed values to confirm.

| Goal | Metric | Proposed target |
| --- | --- | --- |
| Fill sessions | Paid students per session | 25 or more |
| Admissions | TCTC admission enquiries from attendees | 10 |
| B2B pipeline | SMEs contacted / enquiries received | 10 contacted, 2 enquiries |
| Smooth booking | Payments that end in a confirmed seat | 100% |

## 3. Users

| User | Need | Main action |
| --- | --- | --- |
| College student or fresher (BCA, B.Tech, BBA, B.Com) | Affordable, practical skills and placement prep | Book and pay for a seat |
| SME owner, HR or accounts lead | AI and automation training for staff, at their office | Send an enquiry |
| College coordinator | A seminar for their students | Send an enquiry |
| Admin (Eazzio / Thesis team) | Publish sessions, track payments and leads | Use the admin panel |

## 4. Scope

**Phase 0, immediately:** a live `/training` page with a short description and an interest form, so the shared link stops showing “not found”.

**Phase 1, pilot launch:** session listing, session detail, registration and payment, confirmation, corporate and college enquiry form, and a basic admin panel. A Flutter mobile app (browse, book, pay, My bookings with email one-time code sign-in) follows once the web booking flow passes testing.

**Phase 2, after the pilot:** automated WhatsApp reminders, online certificate verification, voucher automation and attendee reviews.

**Out of scope:** recorded courses or an LMS, a custom video platform (use Zoom or Google Meet) and password-based student accounts.

## 5. Pages

| Route | Content |
| --- | --- |
| `/training` | Hero, upcoming sessions, three tracks, how it works, FAQ, contact |
| `/training/[session-slug]` | Outcomes, agenda, date and time, mode, venue, price, seats left, trainer, Book button |
| `/training/corporate` | Sprint formats, price range, Eazzio product demo note, enquiry form for SMEs and colleges |
| `/training/success` | Booking reference and next steps |
| `/training/terms` | Terms, refund and cancellation policy, privacy notice |
| `/training/admin` | Protected admin panel |

## 6. Offerings at launch

| Track | For whom | Schedule | Price | Booking |
| --- | --- | --- | --- | --- |
| Weeknight live webinars | College students and freshers | 7:30 to 9:00 PM IST, 4 a month, online | ₹99 to ₹299 per person | Online payment |
| Sunday hands-on seminars | BCA, B.Tech, BBA and B.Com students | Host colleges or live online, up to 2 a month | ₹299 to ₹499 per person; ₹5,000 to ₹10,000 per college hall | Online payment or enquiry |
| Corporate AI and automation sprints | SMEs, HR and accounts teams | Saturdays or Sundays, half day or 2 days, at client’s office (Jamshedpur and Ranchi) or live online | ₹5,000 to ₹15,000 per sprint | Enquiry, then invoice |
| Custom AI & tech training | Individuals, teams or colleges | Flexible (on request) | Quoted on enquiry | Call / enquiry, then invoice |

Launch titles:

1. Eazzio AI & Placement Prep Lab: ATS resume, AI mock interviews, LinkedIn workflows.
2. Python / Web Dev Mini-Project in 1 Day: a portfolio project built live in 3 hours.
3. AI + Billing, GST & Payroll Automation for SMEs: Excel and Tally workflows with an Eazzio software demo.

## 7. Functional requirements

| ID | Requirement | Priority |
| --- | --- | --- |
| F1 | List published, upcoming sessions, sorted by date, with a filter by track | Must |
| F2 | Registration form: name, mobile, email, city, college or company, consent | Must |
| F3 | Online payment with UPI, Indian cards and international cards; verify on the server before confirming | Must |
| F4 | Limit seats and close booking when a session is full or has started | Must |
| F5 | Send a confirmation email with booking reference; share the joining link only with paid registrants | Must |
| F6 | Issue a ₹500 TCTC voucher code to webinar attendees, single use, valid for 30 days | Should |
| F7 | Enquiry form: organisation, contact person, mobile, team size, location, topic, preferred date | Must |
| F8 | Admin can create, edit, publish and cancel sessions | Must |
| F9 | Admin can view registrations and leads, mark attendance and export CSV | Must |
| F10 | Tag each lead by source and interest (TCTC, Books, Payroll, TR@NSForce) | Should |
| F11 | WhatsApp contact button on all public pages | Should |
| F12 | Generate GST invoices and attendance certificates | Should; manual in the pilot |

## 8. Key flows

**Student:** open a session → fill the form → pay → see the success page → receive the email → get the joining link → attend → receive the voucher and certificate.

**Business or college:** open the corporate page → send the enquiry → team calls within 2 working days → agree scope and date → invoice → deliver on site → follow up on Eazzio software.

If payment fails, the seat is not booked and the user can retry. If a session is cancelled, registrants are told and refunded under the published policy.

## 9. Data model

| Entity | Main fields |
| --- | --- |
| Session | id, slug, title, track, description, mode, venue, start, end, price, capacity, status, meeting link |
| Registration | id, session id, name, mobile, email, city, organisation, payment status, attendance, consent time |
| Payment | id, registration id, gateway order and payment ids, amount, status |
| Lead | id, type, contact details, interest, source, message, status |
| Voucher | code, registration id, value, expiry, redeemed |

## 10. Non-functional requirements

- Mobile first, since most students are likely to book from a phone. Show session times in IST and the visitor’s local time.
- Main content visible within 3 seconds on 4G.
- Reuse the existing eazzio.com design and brand.
- HTTPS, server-side validation, rate limiting on forms, and no card data stored.
- Admin access requires login.
- Clear consent for data use and marketing messages, with a check on obligations under India’s data protection law and overseas laws such as GDPR, including rules for minors.
- Page titles, descriptions and share previews for search and WhatsApp.
- Analytics events: session view, form start, payment success, enquiry sent.

## 11. Tech stack

Eazzio Training is a standalone project with a web app, a backend and a Flutter mobile app. eazzio.com/training is an overview page that links to it. The routes in section 5 belong to the standalone web app.

| Layer | Choice | Use |
| --- | --- | --- |
| Frontend | React, Vite, React Router and Tailwind CSS (existing) | Public pages, admin panel, SEO; share previews need prerendered or server-added tags |
| Backend | Node.js and Express (existing) | Registration, payments, enquiries, admin actions |
| Database | PostgreSQL on Neon (new) | Sessions, registrations, payments, leads, vouchers |
| ORM | Prisma | Schema and migrations |
| Payments | Razorpay | UPI and cards, international payments (needs activation), server-side signature check and webhook |
| Email | Nodemailer over SMTP (existing) | Booking confirmations and joining links |
| Admin login | New admin login (none exists) | Admin-only access |
| Spam protection | Cloudflare Turnstile and rate limiting | Registration and enquiry forms |
| Hosting | Separate from eazzio.com | `Web and API, linked from eazzio.com/training` |
| Live sessions | Zoom or Google Meet | Webinar delivery |
| Analytics | Google Analytics 4 | Funnel events |
| WhatsApp | Click-to-chat link; Business API in Phase 2 | Enquiries, later reminders |

## 12. Rollout plan

| When | Milestone |
| --- | --- |
| Now | Phase 0 page live |
| Week 1 | Approval, payment gateway setup, Phase 1 build, first webinar published |
| Week 2 | First online pilot webinar |
| Week 3 | First Sunday seminar, 25 to 35 students |
| Week 4 | Review revenue and enquiries; contact 10 SMEs in Adityapur and Ranchi |

Payment gateway verification can take several days, so apply early. If it is not ready for Week 2, use a payment link and confirm seats manually.

## 13. Acceptance criteria

- `eazzio.com/training` loads on mobile and desktop.
- A test payment creates one confirmed registration and sends one email.
- A failed or abandoned payment does not confirm a seat.
- A full session cannot be booked.
- An enquiry appears in the admin panel.
- Admin can publish a new session without a code change.

## 14. Open questions for approval

1. Which payment gateway and whose account: Thesis Eduventures or Eazzio?
2. Are listed prices inclusive of GST, and what are the prices for overseas attendees?
3. What is the refund and cancellation policy?
4. Corporate sprints are planned for Saturdays and Sundays. Do Saturdays clash with TCTC working hours?
5. Who follows up on leads, and within what time?
6. Who signs the certificates?


## 15. Booking, Staff Assignment & Event Completion System (Updated Workflow)

All sessions, webinars, seminars, and corporate workshops can be booked on-demand by a client, college, or team.

### Roles & Responsibilities

| Role | Capabilities |
| --- | --- |
| **Client / Attendee** | Book an event or appointment (webinar, seminar, corporate sprint, custom AI/tech training), choose preferred date/time, pay online or request invoice, view booking status, receive joining link, and download certificate/voucher after completion. |
| **Eazzio Admin** | Full CRUD on events, sessions, workshops, webinars, bookings, leads, and staff users. **Assign Staff** to any booked event/session. Review uploaded event-completion photos, approve completion, track payments/revenue, manage vouchers, and export CSV reports. |
| **Assigned Staff / Trainer** | View only assigned events/sessions/workshops, check client details & venue/meeting link, mark attendance, and **at the end of the event upload completion image(s) / proof** to mark the event as **Completed** (pending Admin approval if required). |

### Event Lifecycle
1. `REQUESTED` — Client submits booking/appointment (date, time, topic, mode, batch size).
2. `PAYMENT_PENDING` / `CONFIRMED` — Payment verified (online via Razorpay or invoice confirmed by Admin).
3. `STAFF_ASSIGNED` — Admin assigns one or more Staff/Trainers to the event.
4. `IN_PROGRESS` — Staff delivers the session/workshop and marks attendance.
5. `COMPLETION_UPLOADED` — **Staff uploads end-of-event image(s)/proof** (mandatory to complete).
6. `COMPLETED` — Event marked complete; certificates and eligible ₹500 TCTC vouchers released.
7. `CANCELLED` — Handled under published refund/cancellation policy.

### Additional Functional Requirements (F13–F18)

| ID | Requirement | Priority |
| --- | --- | --- |
| F13 | Client booking/appointment form with preferred date, time slot, mode (online/on-site), location, topic, and team/batch size | Must |
| F14 | Full Admin CRUD for events, sessions, workshops, webinars, and bookings | Must |
| F15 | Admin can assign/reassign **Staff** to any event/session/workshop | Must |
| F16 | Staff portal: view assigned events, delivery checklist, and mark attendance | Must |
| F17 | **Mandatory completion photo upload** by Staff at the end of an event to mark it complete (stored securely; Admin can review) | Must |
| F18 | Notifications for booking confirmation, staff assignment, event completion, and voucher/certificate release | Should |

### Complete Work List (To Build)
- [ ] **Database:** Add `assignedStaffId`, `completionImages[]`, `completedAt`, `completionNotes`, and lifecycle statuses (`REQUESTED`, `STAFF_ASSIGNED`, `IN_PROGRESS`, `COMPLETION_UPLOADED`, `COMPLETED`) to Prisma schema.
- [ ] **Client Booking UI:** Date + time slot + mode + topic booking form wired to payment/invoice flow.
- [ ] **Admin CRUD & Staff Assignment UI:** Create/edit/delete/cancel events, pick Staff from dropdown to assign, view uploaded completion photos.
- [ ] **Staff Portal UI:** Assigned events list, attendance toggle, and **Upload Completion Image** form.
- [ ] **File Upload API:** Secure image upload endpoint (size & MIME-type validation) for event completion proof.
- [ ] **Payments & Notifications:** Razorpay test-mode checkout, idempotent webhook, booking emails, voucher/certificate release on `COMPLETED`.
- [ ] **Verification:** End-to-end test of Client Book → Pay → Admin Assign Staff → Staff Upload Photo → Event Completed.
