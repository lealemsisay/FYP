-- Edilegna Phase 2: non-destructive database integrity + email verification structure.
-- Versioned migration. Does not drop/truncate/recreate tables or modify scholarship/user content.
-- Existing users remain verified to preserve Google OAuth + email/password compatibility.

ALTER TABLE student_profiles
  ADD CONSTRAINT student_profiles_gpa_scale_positive CHECK (gpa_scale > 0);

-- Retain existing profile data; only add the derived verification state.
ALTER TABLE users
  ADD COLUMN email_verified boolean NOT NULL DEFAULT true;

ALTER TABLE users
  ADD COLUMN email_verified_at timestamptz;

CREATE INDEX idx_users_email_verified ON users(email_verified);

CREATE TABLE email_verification_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash text NOT NULL,
  email text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  UNIQUE (user_id, token_hash)
);

CREATE INDEX idx_email_verification_user ON email_verification_tokens(user_id);
CREATE INDEX idx_email_verification_expiry ON email_verification_tokens(expires_at);
CREATE INDEX idx_email_verification_email ON email_verification_tokens(email);

ALTER TABLE scholarship_eligibility
  ADD CONSTRAINT scholarship_eligibility_requirement_type_valid CHECK (
    requirement_type IN (
      'study_level',
      'field_of_study',
      'nationality',
      'country_of_residence',
      'minimum_gpa',
      'english_proficiency',
      'gender',
      'maximum_age',
      'university',
      'other'
    )
  );

ALTER TABLE scholarship_eligibility
  ADD CONSTRAINT scholarship_eligibility_operator_valid CHECK (
    operator IN ('equals', '=', 'in', 'any', 'contains', 'min', 'max', '>=', '<=', '>', '<')
  );
