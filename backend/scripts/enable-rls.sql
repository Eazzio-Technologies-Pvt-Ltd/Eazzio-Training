-- PostgreSQL Row-Level Security (RLS) policy script for Eazzio Training.
-- Apply in production/staging Postgres (after setting app.user_email and app.user_role per transaction if enforcing at DB level).
-- Note: The table owner / superuser role (used by Prisma migrations & admin scripts) bypasses RLS unless FORCE ROW LEVEL SECURITY is set.

ALTER TABLE "Lead" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Participant" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Registration" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Payment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AdminUser" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "EmailOtp" ENABLE ROW LEVEL SECURITY;

-- Admin sees all rows when app.user_role = 'ADMIN'
DROP POLICY IF EXISTS lead_admin_all ON "Lead";
CREATE POLICY lead_admin_all ON "Lead"
  USING (current_setting('app.user_role', true) = 'ADMIN')
  WITH CHECK (current_setting('app.user_role', true) = 'ADMIN');

-- Clients see only their own leads by email
DROP POLICY IF EXISTS lead_client_own ON "Lead";
CREATE POLICY lead_client_own ON "Lead"
  FOR SELECT
  USING (LOWER(email) = LOWER(current_setting('app.user_email', true)));

-- Staff see only leads assigned to them
DROP POLICY IF EXISTS lead_staff_assigned ON "Lead";
CREATE POLICY lead_staff_assigned ON "Lead"
  FOR SELECT
  USING (
    current_setting('app.user_role', true) = 'STAFF'
    AND "assignedStaffId" = current_setting('app.user_id', true)
  );

-- Participants scoped via parent Lead ownership or ADMIN role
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

-- Registrations scoped to ADMIN or owning email
DROP POLICY IF EXISTS registration_admin_all ON "Registration";
CREATE POLICY registration_admin_all ON "Registration"
  USING (current_setting('app.user_role', true) = 'ADMIN')
  WITH CHECK (current_setting('app.user_role', true) = 'ADMIN');

DROP POLICY IF EXISTS registration_client_own ON "Registration";
CREATE POLICY registration_client_own ON "Registration"
  FOR SELECT
  USING (LOWER(email) = LOWER(current_setting('app.user_email', true)));
