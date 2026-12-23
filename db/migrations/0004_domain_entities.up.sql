ALTER TABLE student_profiles
  ADD COLUMN IF NOT EXISTS graduation_year integer,
  ADD COLUMN IF NOT EXISTS consent_notifications boolean NOT NULL DEFAULT true;

ALTER TABLE scholarship_eligibility
  DROP CONSTRAINT IF EXISTS scholarship_eligibility_requirement_type_valid;

ALTER TABLE scholarship_eligibility
  ADD CONSTRAINT scholarship_eligibility_requirement_type_valid CHECK (
    requirement_type IN (
      'study_level','field_of_study','nationality','country_of_residence',
      'minimum_gpa','english_proficiency','gender','maximum_age','graduation_year',
      'university','other'
    )
  );

CREATE TABLE IF NOT EXISTS scholarship_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  slug text NOT NULL UNIQUE,
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS scholarship_category_links (
  scholarship_id uuid NOT NULL REFERENCES scholarships(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES scholarship_categories(id) ON DELETE CASCADE,
  PRIMARY KEY (scholarship_id, category_id)
);

CREATE TABLE IF NOT EXISTS recommendations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  scholarship_id uuid NOT NULL REFERENCES scholarships(id) ON DELETE CASCADE,
  semantic_score numeric(6,4),
  profile_score numeric(6,4),
  final_score numeric(6,4),
  explanation text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, scholarship_id)
);

CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title text NOT NULL,
  message text NOT NULL,
  type text NOT NULL CHECK (type IN ('deadline','recommendation','account','system','scholarship')),
  read_at timestamptz,
  href text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS application_tracking (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  scholarship_id uuid NOT NULL REFERENCES scholarships(id) ON DELETE CASCADE,
  status text NOT NULL CHECK (status IN ('interested','draft','submitted','under_review','accepted','rejected','withdrawn')),
  notes text,
  submitted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, scholarship_id)
);

CREATE INDEX IF NOT EXISTS idx_category_links_category ON scholarship_category_links(category_id);
CREATE INDEX IF NOT EXISTS idx_recommendations_user ON recommendations(user_id, final_score DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON notifications(user_id, created_at DESC) WHERE read_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_application_tracking_user ON application_tracking(user_id, updated_at DESC);
