-- Neon's owner role has BYPASSRLS, so the app switches to this role inside every transaction.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'pathways_app') THEN
    CREATE ROLE pathways_app NOLOGIN;
  END IF;
END
$$;

GRANT pathways_app TO CURRENT_USER;
GRANT USAGE ON SCHEMA public TO pathways_app;
GRANT SELECT, INSERT, UPDATE ON staff_users, requests, assignments TO pathways_app;
GRANT SELECT, INSERT, DELETE ON staff_sessions TO pathways_app;
GRANT SELECT ON providers TO pathways_app;
GRANT SELECT, INSERT ON status_events TO pathways_app;

-- Lets employees see which colleague made each timeline entry.
CREATE POLICY staff_users_staff_read ON staff_users
  FOR SELECT USING (current_setting('app.staff_role', true) IN ('admin', 'employee'));
