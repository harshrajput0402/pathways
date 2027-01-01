CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE staff_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL CHECK (length(trim(full_name)) BETWEEN 1 AND 120),
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  role text NOT NULL CHECK (role IN ('admin', 'employee')),
  must_change_password boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  disabled_at timestamptz
);

CREATE TABLE staff_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id uuid NOT NULL REFERENCES staff_users(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX staff_sessions_staff_id_idx ON staff_sessions(staff_id);
CREATE INDEX staff_sessions_expires_at_idx ON staff_sessions(expires_at);

CREATE TABLE providers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL CHECK (length(trim(full_name)) BETWEEN 1 AND 120),
  email text NOT NULL UNIQUE,
  areas text[] NOT NULL DEFAULT '{}',
  languages text[] NOT NULL DEFAULT '{}',
  specializations text[] NOT NULL DEFAULT '{}',
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX providers_active_idx ON providers(active);

CREATE TABLE requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 120),
  phone text NOT NULL CHECK (length(trim(phone)) BETWEEN 7 AND 32),
  request_type text NOT NULL CHECK (length(trim(request_type)) BETWEEN 1 AND 100),
  city_area text NOT NULL CHECK (length(trim(city_area)) BETWEEN 1 AND 160),
  preferred_date date,
  language text NOT NULL CHECK (language IN ('English', 'Hindi')),
  education_level text CHECK (education_level IS NULL OR length(education_level) <= 120),
  target_country text CHECK (target_country IS NULL OR length(target_country) <= 120),
  career_goal text CHECK (career_goal IS NULL OR length(career_goal) <= 1000),
  notes text CHECK (notes IS NULL OR length(notes) <= 2000),
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'matched', 'closed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX requests_created_at_idx ON requests(created_at DESC);
CREATE INDEX requests_status_idx ON requests(status);
CREATE INDEX requests_request_type_idx ON requests(request_type);
CREATE INDEX requests_city_area_idx ON requests(city_area);
CREATE INDEX requests_phone_created_at_idx ON requests(phone, created_at DESC);

CREATE TABLE assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
  provider_id uuid NOT NULL REFERENCES providers(id),
  assigned_by uuid NOT NULL REFERENCES staff_users(id),
  assigned_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz,
  CHECK (ended_at IS NULL OR ended_at >= assigned_at)
);
CREATE UNIQUE INDEX assignments_one_active_per_request_idx
  ON assignments(request_id) WHERE ended_at IS NULL;
CREATE INDEX assignments_provider_id_idx ON assignments(provider_id);

CREATE TABLE status_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
  actor_id uuid REFERENCES staff_users(id),
  event_type text NOT NULL CHECK (event_type IN ('request_created', 'status_changed', 'provider_assigned')),
  previous_status text CHECK (previous_status IS NULL OR previous_status IN ('new', 'contacted', 'matched', 'closed')),
  new_status text CHECK (new_status IS NULL OR new_status IN ('new', 'contacted', 'matched', 'closed')),
  previous_provider_id uuid REFERENCES providers(id),
  new_provider_id uuid REFERENCES providers(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX status_events_request_created_idx ON status_events(request_id, created_at);

ALTER TABLE staff_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff_users FORCE ROW LEVEL SECURITY;
CREATE POLICY staff_users_auth_read ON staff_users
  FOR SELECT USING (
    current_setting('app.actor', true) = 'auth'
    OR current_setting('app.actor', true) = 'session'
    OR current_setting('app.actor', true) = 'bootstrap'
    OR id = NULLIF(current_setting('app.staff_id', true), '')::uuid
    OR current_setting('app.staff_role', true) = 'admin'
  );
CREATE POLICY staff_users_admin_insert ON staff_users
  FOR INSERT WITH CHECK (
    current_setting('app.actor', true) = 'bootstrap'
    OR current_setting('app.staff_role', true) = 'admin'
  );
CREATE POLICY staff_users_self_or_admin_update ON staff_users
  FOR UPDATE USING (
    id = NULLIF(current_setting('app.staff_id', true), '')::uuid
    OR current_setting('app.staff_role', true) = 'admin'
  )
  WITH CHECK (
    id = NULLIF(current_setting('app.staff_id', true), '')::uuid
    OR current_setting('app.staff_role', true) = 'admin'
  );

ALTER TABLE staff_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff_sessions FORCE ROW LEVEL SECURITY;
CREATE POLICY staff_sessions_auth_access ON staff_sessions
  FOR ALL USING (
    current_setting('app.actor', true) IN ('auth', 'session')
    OR staff_id = NULLIF(current_setting('app.staff_id', true), '')::uuid
  )
  WITH CHECK (
    current_setting('app.actor', true) IN ('auth', 'session')
    OR staff_id = NULLIF(current_setting('app.staff_id', true), '')::uuid
  );

ALTER TABLE providers ENABLE ROW LEVEL SECURITY;
ALTER TABLE providers FORCE ROW LEVEL SECURITY;
CREATE POLICY providers_staff_read ON providers
  FOR SELECT USING (
    current_setting('app.staff_role', true) IN ('admin', 'employee')
    OR current_setting('app.actor', true) = 'seed'
  );
CREATE POLICY providers_admin_seed_insert ON providers
  FOR INSERT WITH CHECK (
    current_setting('app.staff_role', true) = 'admin'
    OR current_setting('app.actor', true) = 'seed'
  );

ALTER TABLE requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE requests FORCE ROW LEVEL SECURITY;
CREATE POLICY requests_public_insert ON requests
  FOR INSERT WITH CHECK (
    current_setting('app.actor', true) IN ('public', 'seed')
    AND status = 'new'
  );
CREATE POLICY requests_staff_read ON requests
  FOR SELECT USING (
    current_setting('app.staff_role', true) IN ('admin', 'employee')
    OR current_setting('app.actor', true) = 'seed'
  );
CREATE POLICY requests_staff_update ON requests
  FOR UPDATE USING (
    current_setting('app.staff_role', true) IN ('admin', 'employee')
    OR current_setting('app.actor', true) = 'seed'
  )
  WITH CHECK (
    current_setting('app.staff_role', true) IN ('admin', 'employee')
    OR current_setting('app.actor', true) = 'seed'
  );

ALTER TABLE assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE assignments FORCE ROW LEVEL SECURITY;
CREATE POLICY assignments_staff_access ON assignments
  FOR ALL USING (
    current_setting('app.staff_role', true) IN ('admin', 'employee')
    OR current_setting('app.actor', true) = 'seed'
  )
  WITH CHECK (
    current_setting('app.staff_role', true) IN ('admin', 'employee')
    OR current_setting('app.actor', true) = 'seed'
  );

ALTER TABLE status_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE status_events FORCE ROW LEVEL SECURITY;
CREATE POLICY status_events_staff_read ON status_events
  FOR SELECT USING (
    current_setting('app.staff_role', true) IN ('admin', 'employee')
    OR current_setting('app.actor', true) = 'seed'
  );
CREATE POLICY status_events_staff_and_public_insert ON status_events
  FOR INSERT WITH CHECK (
    (
      current_setting('app.staff_role', true) IN ('admin', 'employee')
      AND actor_id = NULLIF(current_setting('app.staff_id', true), '')::uuid
      AND event_type IN ('status_changed', 'provider_assigned')
    )
    OR (
      current_setting('app.actor', true) IN ('public', 'seed')
      AND event_type = 'request_created'
      AND actor_id IS NULL
    )
  );
