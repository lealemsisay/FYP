-- Phase 10C: stores local extraction output separately from student profiles.
-- Non-destructive: creates one metadata/result table only.

CREATE TABLE IF NOT EXISTS document_extractions (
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

CREATE INDEX IF NOT EXISTS idx_document_extractions_status
  ON document_extractions(status, updated_at DESC);
