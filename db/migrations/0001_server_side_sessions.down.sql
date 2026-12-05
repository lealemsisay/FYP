-- Reversible downgrade for Edilegna Phase 1A.
-- This file is NOT run automatically. Run only intentionally after reviewing active sessions.
-- Existing users/scholarships are not modified.

DROP TABLE IF EXISTS rate_limits;
DROP TABLE IF EXISTS sessions;
-- schema_migrations is intentionally left in place; remove only this row when reversing.
DELETE FROM schema_migrations WHERE version = '0001' AND name = 'server_side_sessions';
