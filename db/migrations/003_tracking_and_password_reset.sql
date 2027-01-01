CREATE POLICY requests_tracking_read ON requests
  FOR SELECT USING (
    current_setting('app.actor', true) = 'tracking'
    AND id = NULLIF(current_setting('app.tracking_id', true), '')::uuid
  );

CREATE POLICY staff_sessions_admin_delete ON staff_sessions
  FOR DELETE USING (current_setting('app.staff_role', true) = 'admin');
CREATE POLICY staff_sessions_admin_read ON staff_sessions
  FOR SELECT USING (current_setting('app.staff_role', true) = 'admin');
