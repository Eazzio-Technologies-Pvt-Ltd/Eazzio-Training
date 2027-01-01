-- PostgreSQL / NeonDB Row-Level Security (RLS) policy script for Eazzio Training.
-- Apply in staging/production Postgres AFTER configuring a non-owner DB role and setting
-- app.user_role / app.user_email / app.user_id per transaction (SET LOCAL).
-- Note: The table owner / superuser role (used by Prisma migrations) bypasses RLS unless FORCE ROW LEVEL SECURITY is set.

ALTER TABLE "Lead" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Participant" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Registration" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Payment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AdminUser" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "EmailOtp" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Certificate" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Voucher" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "RefreshToken" ENABLE ROW LEVEL SECURITY;

-- Lead
DROP POLICY IF EXISTS lead_admin_all ON "Lead";
CREATE POLICY lead_admin_all ON "Lead"
  USING (current_setting('app.user_role', true) = 'ADMIN')
  WITH CHECK (current_setting('app.user_role', true) = 'ADMIN');

DROP POLICY IF EXISTS lead_client_own ON "Lead";
CREATE POLICY lead_client_own ON "Lead"
  FOR SELECT
  USING (LOWER(email) = LOWER(current_setting('app.user_email', true)));

DROP POLICY IF EXISTS lead_staff_assigned ON "Lead";
CREATE POLICY lead_staff_assigned ON "Lead"
  FOR SELECT
  USING (
    current_setting('app.user_role', true) = 'STAFF'
    AND "assignedStaffId" = current_setting('app.user_id', true)
  );

-- Participant
DROP POLICY IF EXISTS participant_admin_all ON "Participant";
CREATE POLICY participant_admin_all ON "Participant"
  USING (current_setting('app.user_role', true) = 'ADMIN')
  WITH CHECK (current_setting('app.user_role', true) = 'ADMIN');

DROP POLICY IF EXISTS participant_client_own ON "Participant";
CREATE POLICY participant_client_own ON "Participant"
  USING (
    EXISTS (
      SELECT 1 FROM "Lead" l
      WHERE l.id = "Participant"."leadId"
        AND LOWER(l.email) = LOWER(current_setting('app.user_email', true))
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM "Lead" l
      WHERE l.id = "Participant"."leadId"
        AND LOWER(l.email) = LOWER(current_setting('app.user_email', true))
    )
  );

-- Registration
DROP POLICY IF EXISTS registration_admin_all ON "Registration";
CREATE POLICY registration_admin_all ON "Registration"
  USING (current_setting('app.user_role', true) = 'ADMIN')
  WITH CHECK (current_setting('app.user_role', true) = 'ADMIN');

DROP POLICY IF EXISTS registration_client_own ON "Registration";
CREATE POLICY registration_client_own ON "Registration"
  FOR SELECT
  USING (LOWER(email) = LOWER(current_setting('app.user_email', true)));

-- Payment (scoped to ADMIN or owning Registration email)
DROP POLICY IF EXISTS payment_admin_all ON "Payment";
CREATE POLICY payment_admin_all ON "Payment"
  USING (current_setting('app.user_role', true) = 'ADMIN')
  WITH CHECK (current_setting('app.user_role', true) = 'ADMIN');

DROP POLICY IF EXISTS payment_client_own ON "Payment";
CREATE POLICY payment_client_own ON "Payment"
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM "Registration" r
      WHERE r.id = "Payment"."registrationId"
        AND LOWER(r.email) = LOWER(current_setting('app.user_email', true))
    )
  );

-- AdminUser (ADMIN manages all; users see/update only their own record)
DROP POLICY IF EXISTS admin_user_admin_all ON "AdminUser";
CREATE POLICY admin_user_admin_all ON "AdminUser"
  USING (current_setting('app.user_role', true) = 'ADMIN')
  WITH CHECK (current_setting('app.user_role', true) = 'ADMIN');

DROP POLICY IF EXISTS admin_user_self ON "AdminUser";
CREATE POLICY admin_user_self ON "AdminUser"
  FOR SELECT
  USING (id = current_setting('app.user_id', true));

-- EmailOtp (ADMIN/backend service role only)
DROP POLICY IF EXISTS email_otp_admin_all ON "EmailOtp";
CREATE POLICY email_otp_admin_all ON "EmailOtp"
  USING (current_setting('app.user_role', true) = 'ADMIN')
  WITH CHECK (current_setting('app.user_role', true) = 'ADMIN');

-- Certificate (ADMIN manages all; recipients view own)
DROP POLICY IF EXISTS certificate_admin_all ON "Certificate";
CREATE POLICY certificate_admin_all ON "Certificate"
  USING (current_setting('app.user_role', true) = 'ADMIN')
  WITH CHECK (current_setting('app.user_role', true) = 'ADMIN');

DROP POLICY IF EXISTS certificate_client_own ON "Certificate";
CREATE POLICY certificate_client_own ON "Certificate"
  FOR SELECT
  USING (LOWER("recipientEmail") = LOWER(current_setting('app.user_email', true)));

-- Voucher (ADMIN manages all; owning Registration email views own)
DROP POLICY IF EXISTS voucher_admin_all ON "Voucher";
CREATE POLICY voucher_admin_all ON "Voucher"
  USING (current_setting('app.user_role', true) = 'ADMIN')
  WITH CHECK (current_setting('app.user_role', true) = 'ADMIN');

DROP POLICY IF EXISTS voucher_client_own ON "Voucher";
CREATE POLICY voucher_client_own ON "Voucher"
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM "Registration" r
      WHERE r.id = "Voucher"."registrationId"
        AND LOWER(r.email) = LOWER(current_setting('app.user_email', true))
    )
  );

-- RefreshToken (strictly owner or ADMIN)
DROP POLICY IF EXISTS refresh_token_admin_all ON "RefreshToken";
CREATE POLICY refresh_token_admin_all ON "RefreshToken"
  USING (current_setting('app.user_role', true) = 'ADMIN')
  WITH CHECK (current_setting('app.user_role', true) = 'ADMIN');

DROP POLICY IF EXISTS refresh_token_self ON "RefreshToken";
CREATE POLICY refresh_token_self ON "RefreshToken"
  USING ("userId" = current_setting('app.user_id', true))
  WITH CHECK ("userId" = current_setting('app.user_id', true));
