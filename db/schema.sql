-- Edlegna — AI-Assisted Scholarship Discovery & Recommendation System
-- PostgreSQL schema

CREATE EXTENSION IF NOT EXISTS pgcrypto;

DROP TABLE IF EXISTS search_history CASCADE;
DROP TABLE IF EXISTS bookmarks CASCADE;
DROP TABLE IF EXISTS scholarship_embeddings CASCADE;
DROP TABLE IF EXISTS scholarship_documents CASCADE;
DROP TABLE IF EXISTS scholarship_benefits CASCADE;
DROP TABLE IF EXISTS scholarship_eligibility CASCADE;
DROP TABLE IF EXISTS scholarships CASCADE;
DROP TABLE IF EXISTS oauth_accounts CASCADE;
DROP TABLE IF EXISTS student_profiles CASCADE;
DROP TABLE IF EXISTS users CASCADE;

CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  email text NOT NULL UNIQUE,
  password_hash text,
  role text NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
  account_status text NOT NULL DEFAULT 'active' CHECK (account_status IN ('active', 'disabled')),
  profile_picture_url text,
  totp_secret text,
  totp_enabled boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE oauth_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider text NOT NULL CHECK (provider IN ('google')),
  provider_account_id text NOT NULL,
  email text,
  name text,
  picture_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider, provider_account_id)
);

CREATE TABLE student_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  university text,
  department text,
  field_of_study text,
  academic_level text CHECK (academic_level IN ('Undergraduate', 'Masters', 'PhD', 'Diploma', 'Postdoctoral') OR academic_level IS NULL),
  gpa numeric(5,2) CHECK (gpa IS NULL OR (gpa >= 0 AND gpa <= gpa_scale)),
  gpa_scale numeric(5,2) NOT NULL DEFAULT 4.0,
  nationality text,
  country_of_residence text,
  preferred_destinations text[] NOT NULL DEFAULT '{}',
  scholarship_interests text[] NOT NULL DEFAULT '{}',
  english_test text,
  english_score numeric(4,1),
  date_of_birth date,
  gender text,
  phone text,
  bio text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE scholarships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text NOT NULL UNIQUE,
  summary text NOT NULL,
  description text NOT NULL,
  provider text NOT NULL,
  provider_url text,
  study_destination text NOT NULL,
  study_levels text[] NOT NULL DEFAULT '{}',
  fields_of_study text[] NOT NULL DEFAULT '{}',
  funding_type text NOT NULL DEFAULT 'Fully funded',
  benefits_summary text,
  application_deadline date,
  official_url text NOT NULL,
  source_url text,
  last_verified_at date,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'expired')),
  created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE scholarship_eligibility (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scholarship_id uuid NOT NULL REFERENCES scholarships(id) ON DELETE CASCADE,
  requirement_type text NOT NULL,
  description text NOT NULL,
  operator text NOT NULL DEFAULT 'equals',
  expected_value text,
  is_required boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0
);

CREATE TABLE scholarship_benefits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scholarship_id uuid NOT NULL REFERENCES scholarships(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  sort_order integer NOT NULL DEFAULT 0
);

CREATE TABLE scholarship_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scholarship_id uuid NOT NULL REFERENCES scholarships(id) ON DELETE CASCADE,
  title text NOT NULL,
  url text NOT NULL,
  document_type text NOT NULL DEFAULT 'Guideline',
  sort_order integer NOT NULL DEFAULT 0
);

CREATE TABLE scholarship_embeddings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scholarship_id uuid NOT NULL UNIQUE REFERENCES scholarships(id) ON DELETE CASCADE,
  model_name text NOT NULL,
  content_hash text NOT NULL,
  embedding jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE bookmarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  scholarship_id uuid NOT NULL REFERENCES scholarships(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, scholarship_id)
);

CREATE TABLE search_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  query text NOT NULL,
  filters jsonb NOT NULL DEFAULT '{}',
  result_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE student_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  original_filename text NOT NULL,
  storage_filename text NOT NULL UNIQUE,
  mime_type text NOT NULL,
  file_size bigint NOT NULL CHECK (file_size > 0),
  sha256 text NOT NULL,
  storage_path text NOT NULL,
  category text NOT NULL DEFAULT 'other'
    CHECK (category IN ('transcript', 'certificate', 'cv', 'other')),
  processing_status text NOT NULL DEFAULT 'uploaded'
    CHECK (processing_status IN ('uploaded', 'processing', 'extracted', 'failed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT student_documents_owner_checksum_unique UNIQUE (user_id, sha256)
);

CREATE TABLE document_extractions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid NOT NULL UNIQUE REFERENCES student_documents(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'uploaded'
    CHECK (status IN ('uploaded', 'processing', 'extracted', 'partial', 'failed')),
  document_type text,
  extracted_text text NOT NULL DEFAULT '',
  locations jsonb NOT NULL DEFAULT '[]'::jsonb,
  ocr_used boolean NOT NULL DEFAULT false,
  warnings jsonb NOT NULL DEFAULT '[]'::jsonb,
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_scholarships_status ON scholarships(status);
CREATE INDEX idx_scholarships_deadline ON scholarships(application_deadline);
CREATE INDEX idx_scholarships_levels ON scholarships USING GIN(study_levels);
CREATE INDEX idx_scholarships_fields ON scholarships USING GIN(fields_of_study);
CREATE INDEX idx_eligibility_scholarship ON scholarship_eligibility(scholarship_id);
CREATE INDEX idx_benefits_scholarship ON scholarship_benefits(scholarship_id);
CREATE INDEX idx_documents_scholarship ON scholarship_documents(scholarship_id);
CREATE INDEX idx_bookmarks_user ON bookmarks(user_id);
CREATE INDEX idx_history_user ON search_history(user_id, created_at DESC);
CREATE INDEX idx_users_email ON users(email);
CREATE UNIQUE INDEX idx_users_email_lower ON users(lower(email));
CREATE INDEX idx_oauth_accounts_user ON oauth_accounts(user_id);
CREATE INDEX idx_oauth_accounts_provider_email ON oauth_accounts(provider, email);
CREATE INDEX idx_student_documents_user ON student_documents(user_id, created_at DESC);
CREATE INDEX idx_student_documents_sha ON student_documents(sha256);
CREATE INDEX idx_document_extractions_status ON document_extractions(status, updated_at DESC);
