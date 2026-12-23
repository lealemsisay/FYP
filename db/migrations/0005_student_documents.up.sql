-- Phase 10B: private student document storage metadata.
-- Non-destructive: creates a new table only. Existing users, student profiles,
-- scholarships and scholarship_documents are untouched.

CREATE TABLE IF NOT EXISTS student_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  original_filename text NOT NULL,
  -- Generated identifier used on disk; never derived from user input.
  storage_filename text NOT NULL UNIQUE,
  mime_type text NOT NULL,
  file_size bigint NOT NULL CHECK (file_size > 0),
  sha256 text NOT NULL,
  -- Path relative to the private storage root (DOCUMENT_STORAGE_DIR).
  storage_path text NOT NULL,
  category text NOT NULL DEFAULT 'other'
    CHECK (category IN ('transcript', 'certificate', 'cv', 'other')),
  processing_status text NOT NULL DEFAULT 'uploaded'
    CHECK (processing_status IN ('uploaded', 'processing', 'extracted', 'failed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  -- One copy per student per identical file; duplicates are returned, not stored twice.
  CONSTRAINT student_documents_owner_checksum_unique UNIQUE (user_id, sha256)
);

CREATE INDEX IF NOT EXISTS idx_student_documents_user
  ON student_documents(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_student_documents_sha
  ON student_documents(sha256);
