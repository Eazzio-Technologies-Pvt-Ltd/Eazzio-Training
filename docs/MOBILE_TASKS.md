# Eazzio Training — Mobile App Task Checklist

Tick `[x]` only after verified working on the phone with proof. No backend changes without asking.

## TASK 1: Login and security
- [ ] Store tokens and user in `flutter_secure_storage`
- [ ] Restore the session on app restart
- [ ] Single-flight token refresh
- [ ] Logout revokes the token and clears storage
- [ ] Router guards: signed out, client, staff, admin
- [ ] Role Selector passes the role; Login shows it and blocks a mismatch
- [ ] Show server error messages; handle session expired

## TASK 2: Admin
- [ ] Edit Request: headcount, per-head price, quote, advance, balance, trainer, stage, notes
- [ ] Requests: KPIs, stage change, completion photo preview
- [ ] Services: add, edit, activate/deactivate
- [ ] Sessions: match the web tab
- [ ] Staff: add (show setup link), enable/disable
- [ ] Clients: search, enable/disable
- [ ] Registrations: filter, present/absent, issue certificates
- [ ] CSV exports: save or share the file

## TASK 3: Staff
- [ ] Job photo upload (camera/gallery, jpg/png, max 5 MB)
- [ ] Session proof upload
- [ ] Completed tab: photo preview

## TASK 4: Client
- [ ] Book: service dropdown and detail, mode, venue, date, time, duration, consent
- [ ] Appointments: date, venue, notes, error state
- [ ] Participants: edit, CSV upload, sample file, failed-row summary
- [ ] Overview screen (`GET /me/bookings`)
- [ ] Services: detail on tap
- [ ] Vouchers screen
- [ ] Certificates: issue date, print, error state
- [ ] Profile: delete account with confirmation

## TASK 5: Auth and public pages
- [ ] Signup: password strength, consent checkbox
- [ ] Forgot Password: step indicator, server errors
- [ ] Verify Certificate screen inside the app
- [ ] Terms, Privacy, Refund (keep placeholders)

## TASK 6: Release checks
- [ ] `flutter analyze` is clean
- [ ] Test all three roles on phone; save logcat and a bug report
- [ ] Confirm a wrong role cannot open other screens
- [ ] Use an HTTPS API URL and turn off cleartext traffic
- [ ] Set up release signing

## ON HOLD (ask user first)
- [ ] Payment, Session Detail registration, Booking Success
- [ ] Edit Profile and photo (no backend API)
- [ ] Public Home page
