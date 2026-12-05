-- Reversible Phase 2 downgrade. NOT run automatically; preserves users/scholarships.
DROP TABLE IF EXISTS email_verification_tokens;

ALTER TABLE scholarship_eligibility DROP CONSTRAINT IF EXISTS scholarship_eligibility_operator_valid;
ALTER TABLE scholarship_eligibility DROP CONSTRAINT IF EXISTS scholarship_eligibility_requirement_type_valid;

DROP INDEX IF EXISTS idx_users_email_verified;
ALTER TABLE users DROP COLUMN IF EXISTS email_verified_at;
ALTER TABLE users DROP COLUMN IF EXISTS email_verified;

ALTER TABLE student_profiles DROP CONSTRAINT IF EXISTS student_profiles_gpa_scale_positive;
