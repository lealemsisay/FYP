DROP TABLE IF EXISTS application_tracking CASCADE;
DROP TABLE IF EXISTS notifications CASCADE;
DROP TABLE IF EXISTS recommendations CASCADE;
DROP TABLE IF EXISTS scholarship_category_links CASCADE;
DROP TABLE IF EXISTS scholarship_categories CASCADE;
ALTER TABLE scholarship_eligibility
  DROP CONSTRAINT IF EXISTS scholarship_eligibility_requirement_type_valid;
ALTER TABLE scholarship_eligibility
  ADD CONSTRAINT scholarship_eligibility_requirement_type_valid CHECK (
    requirement_type IN (
      'study_level','field_of_study','nationality','country_of_residence',
      'minimum_gpa','english_proficiency','gender','maximum_age','university','other'
    )
  );
ALTER TABLE student_profiles DROP COLUMN IF EXISTS consent_notifications;
ALTER TABLE student_profiles DROP COLUMN IF EXISTS graduation_year;
